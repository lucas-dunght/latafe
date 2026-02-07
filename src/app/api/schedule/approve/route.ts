import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateSchedule } from "@/lib/schedule-validators";
import { sendNotification } from "@/lib/notification-sender";

// POST /api/schedule/approve — Approve a weekly schedule
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { scheduleId } = body;

  if (!scheduleId) {
    return NextResponse.json(
      { error: "scheduleId is required" },
      { status: 400 }
    );
  }

  const schedule = await prisma.weeklySchedule.findUnique({
    where: { id: scheduleId },
    include: {
      assignments: {
        include: {
          employee: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!schedule) {
    return NextResponse.json(
      { error: "Schedule not found" },
      { status: 404 }
    );
  }

  // Validate
  const employees = schedule.assignments.map((a) => ({
    id: a.employee.id,
    name: a.employee.name,
  }));

  const validation = validateSchedule(
    schedule.assignments.map((a) => ({
      employeeId: a.employeeId,
      employeeName: a.employee.name,
      dayOfWeek: a.dayOfWeek,
      shift: a.shift,
      isPeakExtra: a.isPeakExtra,
    })),
    employees
  );

  if (!validation.isValid) {
    return NextResponse.json(
      {
        error: "Lịch chưa hợp lệ",
        errors: validation.errors,
        warnings: validation.warnings,
      },
      { status: 400 }
    );
  }

  // Approve
  const updated = await prisma.weeklySchedule.update({
    where: { id: scheduleId },
    data: {
      status: "APPROVED",
      approvedBy: session.user.id,
      approvedAt: new Date(),
    },
  });

  // Send notifications to each employee
  const SHIFT_LABELS: Record<string, string> = { MORNING: "Sáng", AFTERNOON: "Chiều", EVENING: "Tối" };
  const DAY_LABELS: Record<string, string> = { MON: "T2", TUE: "T3", WED: "T4", THU: "T5", FRI: "T6", SAT: "T7", SUN: "CN" };
  const ALL_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

  const weekEnd = new Date(schedule.weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekRange = `${schedule.weekStart.getDate().toString().padStart(2, "0")}/${(schedule.weekStart.getMonth() + 1).toString().padStart(2, "0")} - ${weekEnd.getDate().toString().padStart(2, "0")}/${(weekEnd.getMonth() + 1).toString().padStart(2, "0")}`;

  const byEmployee = new Map<string, string[]>();
  const assignedDays = new Map<string, Set<string>>();
  for (const a of schedule.assignments) {
    if (!byEmployee.has(a.employeeId)) {
      byEmployee.set(a.employeeId, []);
      assignedDays.set(a.employeeId, new Set());
    }
    byEmployee.get(a.employeeId)!.push(`${DAY_LABELS[a.dayOfWeek] || a.dayOfWeek}: ${SHIFT_LABELS[a.shift] || a.shift}`);
    assignedDays.get(a.employeeId)!.add(a.dayOfWeek);
  }

  for (const [empId, lines] of byEmployee) {
    const daysOff = ALL_DAYS.filter((d) => !assignedDays.get(empId)?.has(d)).map((d) => DAY_LABELS[d] || d).join(", ") || "Không có";
    sendNotification({
      employeeId: empId,
      type: "SCHEDULE_APPROVED",
      data: { weekRange, assignments: lines.join("\n"), daysOff },
    }).catch(console.error);
  }

  return NextResponse.json({ approved: true, schedule: updated });
}
