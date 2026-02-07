import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWeekStart } from "@/lib/week-utils";
import {
  autoSchedule,
  type RegistrationInput,
  type EmployeeInput,
} from "@/lib/scheduling-engine";

// POST /api/schedule/auto-assign — Run auto-scheduling algorithm
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const weekStart = getWeekStart(new Date(body.weekStart));

  // Fetch registrations
  const registrations = await prisma.scheduleRegistration.findMany({
    where: { weekStart },
    include: {
      employee: { select: { id: true, name: true, type: true } },
    },
    orderBy: { submittedAt: "asc" },
  });

  // Fetch active employees
  const employees = await prisma.employee.findMany({
    where: { isActive: true },
    select: { id: true, name: true, type: true },
  });

  // Transform to engine input
  const regInputs: RegistrationInput[] = registrations.map((r) => ({
    employeeId: r.employeeId,
    employeeName: r.employee.name,
    employeeType: r.employee.type,
    dayOfWeek: r.dayOfWeek as RegistrationInput["dayOfWeek"],
    shiftType: r.shiftType as "OR" | "AND",
    shifts: r.shifts as RegistrationInput["shifts"],
    submittedAt: r.submittedAt,
  }));

  const empInputs: EmployeeInput[] = employees.map((e) => ({
    id: e.id,
    name: e.name,
    type: e.type,
  }));

  // Run scheduling engine
  const config = {
    employeesPerShift: body.config?.employeesPerShift || 2,
    minDaysOff: body.config?.minDaysOff || 1,
    maxDaysOff: body.config?.maxDaysOff || 2,
  };

  const result = autoSchedule(regInputs, empInputs, config);

  // Save to database: create/update WeeklySchedule + assignments
  const schedule = await prisma.weeklySchedule.upsert({
    where: { weekStart },
    create: {
      weekStart,
      status: "DRAFT",
    },
    update: {
      status: "DRAFT",
      approvedBy: null,
      approvedAt: null,
    },
  });

  // Delete existing assignments for this schedule
  await prisma.scheduleAssignment.deleteMany({
    where: { scheduleId: schedule.id },
  });

  // Create new assignments
  for (const assignment of result.assignments) {
    await prisma.scheduleAssignment.create({
      data: {
        scheduleId: schedule.id,
        employeeId: assignment.employeeId,
        dayOfWeek: assignment.dayOfWeek,
        shift: assignment.shift,
        isPeakExtra: assignment.isPeakExtra,
        peakStartTime: assignment.peakStartTime || null,
        peakEndTime: assignment.peakEndTime || null,
        status: "ASSIGNED",
      },
    });
  }

  // Reload schedule with assignments
  const fullSchedule = await prisma.weeklySchedule.findUnique({
    where: { id: schedule.id },
    include: {
      assignments: {
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              type: true,
              employeeCode: true,
            },
          },
        },
        orderBy: [{ dayOfWeek: "asc" }, { shift: "asc" }],
      },
    },
  });

  return NextResponse.json({
    schedule: fullSchedule,
    conflicts: result.conflicts,
    warnings: result.warnings,
    stats: result.stats,
  });
}
