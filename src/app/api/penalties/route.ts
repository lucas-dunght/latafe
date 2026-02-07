import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/penalties — List penalties for a month
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const month = searchParams.get("month");
  const employeeId = searchParams.get("employeeId");

  if (!month) {
    return NextResponse.json({ error: "month is required" }, { status: 400 });
  }

  const monthDate = new Date(month);
  const startOfMonth = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth(),
    1
  );
  const endOfMonth = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth() + 1,
    0,
    23,
    59,
    59
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    month: { gte: startOfMonth, lte: endOfMonth },
  };

  if (session.user.role !== "BOSS") {
    where.employeeId = session.user.employeeId;
  } else if (employeeId) {
    where.employeeId = employeeId;
  }

  const penalties = await prisma.penalty.findMany({
    where,
    include: {
      employee: {
        select: { id: true, name: true, employeeCode: true, type: true },
      },
      attendance: {
        select: {
          id: true,
          date: true,
          clockIn: true,
          assignedShift: true,
          lateMinutes: true,
        },
      },
    },
    orderBy: [{ lateCount: "asc" }],
  });

  // Build summary
  const totalLate = penalties.length;
  const totalReminders = penalties.filter(
    (p) => p.notificationType === "REMINDER"
  ).length;
  const totalPenalized = penalties.filter(
    (p) => p.penaltyAmount > 0
  ).length;
  const totalAmount = penalties.reduce((s, p) => s + p.penaltyAmount, 0);

  // By employee
  const byEmpMap = new Map<
    string,
    { employeeId: string; name: string; lateCount: number; totalPenalty: number }
  >();
  for (const p of penalties) {
    if (!byEmpMap.has(p.employeeId)) {
      byEmpMap.set(p.employeeId, {
        employeeId: p.employeeId,
        name: p.employee.name,
        lateCount: 0,
        totalPenalty: 0,
      });
    }
    const entry = byEmpMap.get(p.employeeId)!;
    entry.lateCount++;
    entry.totalPenalty += p.penaltyAmount;
  }

  const byEmployee = Array.from(byEmpMap.values())
    .map((e) => ({
      ...e,
      status:
        e.lateCount >= 3
          ? "critical"
          : e.lateCount === 2
            ? "warning"
            : "ok",
    }))
    .sort((a, b) => b.totalPenalty - a.totalPenalty);

  return NextResponse.json({
    penalties,
    summary: {
      totalLate,
      totalReminders,
      totalPenalized,
      totalAmount,
      byEmployee,
    },
  });
}
