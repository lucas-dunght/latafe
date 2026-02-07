import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWeekStart } from "@/lib/week-utils";
import { validateRegistration } from "@/lib/schedule-validators";

// GET /api/registration — List registrations for a week
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const weekStartParam = searchParams.get("weekStart");
  if (!weekStartParam) {
    return NextResponse.json(
      { error: "weekStart is required" },
      { status: 400 }
    );
  }

  const weekStart = getWeekStart(new Date(weekStartParam));

  // Get registrations
  const where: Record<string, unknown> = {
    weekStart,
  };

  // Employees only see their own
  if (session.user.role !== "BOSS") {
    where.employeeId = session.user.employeeId;
  }

  const registrations = await prisma.scheduleRegistration.findMany({
    where,
    include: { employee: { select: { id: true, name: true, type: true, employeeCode: true } } },
    orderBy: { submittedAt: "asc" },
  });

  // Build summary for Boss
  let summary = null;
  if (session.user.role === "BOSS") {
    const allEmployees = await prisma.employee.findMany({
      where: { isActive: true },
      select: { id: true, name: true, type: true, employeeCode: true },
      orderBy: { employeeCode: "asc" },
    });

    const registeredIds = new Set(registrations.map((r) => r.employeeId));
    const unregistered = allEmployees.filter(
      (e) => !registeredIds.has(e.id)
    );

    // Build day×shift summary
    const byDayShift: Record<
      string,
      Record<string, { count: number; employees: { id: string; name: string; shiftType: string }[] }>
    > = {};

    for (const reg of registrations) {
      const day = reg.dayOfWeek;
      if (!byDayShift[day]) byDayShift[day] = {};
      for (const shift of reg.shifts) {
        if (!byDayShift[day][shift]) {
          byDayShift[day][shift] = { count: 0, employees: [] };
        }
        byDayShift[day][shift].count++;
        byDayShift[day][shift].employees.push({
          id: reg.employeeId,
          name: reg.employee.name,
          shiftType: reg.shiftType,
        });
      }
    }

    summary = {
      totalEmployees: allEmployees.length,
      registeredCount: registeredIds.size,
      unregistered,
      byDayShift,
    };
  }

  // Check if locked
  const isLocked = registrations.some((r) => r.isLocked);

  return NextResponse.json({
    registrations,
    summary,
    isLocked,
    weekStart: weekStart.toISOString(),
  });
}

// POST /api/registration — Create/update registration
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const employeeId = session.user.employeeId;
  if (!employeeId) {
    return NextResponse.json(
      { error: "No employee profile linked" },
      { status: 400 }
    );
  }

  const body = await request.json();
  const { weekStart: weekStartStr, entries } = body;

  if (!weekStartStr || !entries || !Array.isArray(entries)) {
    return NextResponse.json(
      { error: "weekStart and entries are required" },
      { status: 400 }
    );
  }

  const weekStart = getWeekStart(new Date(weekStartStr));

  // Check if locked
  const existing = await prisma.scheduleRegistration.findFirst({
    where: { employeeId, weekStart, isLocked: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Đăng ký đã bị khóa, không thể sửa" },
      { status: 400 }
    );
  }

  // Validate
  const validation = validateRegistration(entries);
  if (!validation.isValid) {
    return NextResponse.json(
      { error: validation.errors.join("; ") },
      { status: 400 }
    );
  }

  // Upsert each day's registration
  const results = [];
  for (const entry of entries) {
    if (entry.shifts.length === 0) {
      // Delete existing registration for this day if exists
      await prisma.scheduleRegistration.deleteMany({
        where: { employeeId, weekStart, dayOfWeek: entry.dayOfWeek },
      });
      continue;
    }

    const shiftType =
      entry.shifts.length >= 2
        ? entry.shiftType || "OR"
        : "OR";

    const result = await prisma.scheduleRegistration.upsert({
      where: {
        employeeId_weekStart_dayOfWeek: {
          employeeId,
          weekStart,
          dayOfWeek: entry.dayOfWeek,
        },
      },
      create: {
        employeeId,
        weekStart,
        dayOfWeek: entry.dayOfWeek,
        shiftType,
        shifts: entry.shifts,
        submittedAt: new Date(),
      },
      update: {
        shiftType,
        shifts: entry.shifts,
        submittedAt: new Date(),
      },
    });
    results.push(result);
  }

  return NextResponse.json({ data: results }, { status: 201 });
}
