import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/attendance/summary — Monthly attendance summary
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const month = searchParams.get("month");

  if (!month) {
    return NextResponse.json(
      { error: "month is required" },
      { status: 400 }
    );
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
    date: { gte: startOfMonth, lte: endOfMonth },
  };

  // Non-boss can only see their own
  if (session.user.role !== "BOSS") {
    where.employeeId = session.user.employeeId;
  }

  const records = await prisma.attendanceRecord.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          name: true,
          employeeCode: true,
          type: true,
        },
      },
    },
    orderBy: [{ date: "asc" }, { clockIn: "asc" }],
  });

  const totalRecords = records.length;
  const onTime = records.filter((r) => r.status === "NORMAL").length;
  const late = records.filter((r) => r.status === "LATE").length;
  const absent = records.filter((r) => r.status === "ABSENT").length;

  // Group by employee
  const byEmployeeMap = new Map<
    string,
    {
      employeeId: string;
      employeeCode: string;
      name: string;
      totalShifts: number;
      totalHours: number;
      lateCount: number;
      absentCount: number;
      earlyBirdCount: number;
    }
  >();

  for (const r of records) {
    const key = r.employeeId;
    if (!byEmployeeMap.has(key)) {
      byEmployeeMap.set(key, {
        employeeId: r.employeeId,
        employeeCode: r.employee.employeeCode,
        name: r.employee.name,
        totalShifts: 0,
        totalHours: 0,
        lateCount: 0,
        absentCount: 0,
        earlyBirdCount: 0,
      });
    }
    const entry = byEmployeeMap.get(key)!;
    entry.totalShifts++;
    entry.totalHours += r.actualHours;
    if (r.isLate) entry.lateCount++;
    if (r.status === "ABSENT") entry.absentCount++;
    if (r.isEarlyBird) entry.earlyBirdCount++;
  }

  const byEmployee = Array.from(byEmployeeMap.values()).sort(
    (a, b) => a.employeeCode.localeCompare(b.employeeCode)
  );

  return NextResponse.json({
    totalRecords,
    onTime,
    late,
    absent,
    byEmployee,
  });
}
