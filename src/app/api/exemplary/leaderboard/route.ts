import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/exemplary/leaderboard — Leaderboard for a month
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const month = searchParams.get("month");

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

  // Get exemplary points grouped by employee
  const points = await prisma.exemplaryPoint.findMany({
    where: {
      date: { gte: startOfMonth, lte: endOfMonth },
    },
    include: {
      employee: {
        select: { id: true, name: true, employeeCode: true },
      },
    },
  });

  // Get morning attendance records for avg clock-in/out
  const morningRecords = await prisma.attendanceRecord.findMany({
    where: {
      date: { gte: startOfMonth, lte: endOfMonth },
      assignedShift: "MORNING",
    },
    select: {
      employeeId: true,
      clockIn: true,
      clockOut: true,
    },
  });

  // Group points
  const pointsByEmp = new Map<
    string,
    {
      employeeId: string;
      name: string;
      employeeCode: string;
      totalPoints: number;
    }
  >();

  for (const p of points) {
    if (!pointsByEmp.has(p.employeeId)) {
      pointsByEmp.set(p.employeeId, {
        employeeId: p.employeeId,
        name: p.employee.name,
        employeeCode: p.employee.employeeCode,
        totalPoints: 0,
      });
    }
    pointsByEmp.get(p.employeeId)!.totalPoints += p.points;
  }

  // Calculate avg clock-in/out
  const timeToMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const minToTime = (m: number) => {
    const h = Math.floor(m / 60);
    const min = Math.round(m) % 60;
    return `${h.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;
  };

  const morningByEmp = new Map<
    string,
    { clockIns: number[]; clockOuts: number[]; count: number }
  >();
  for (const r of morningRecords) {
    if (!morningByEmp.has(r.employeeId)) {
      morningByEmp.set(r.employeeId, { clockIns: [], clockOuts: [], count: 0 });
    }
    const entry = morningByEmp.get(r.employeeId)!;
    entry.clockIns.push(timeToMin(r.clockIn));
    entry.clockOuts.push(timeToMin(r.clockOut));
    entry.count++;
  }

  const leaderboard = Array.from(pointsByEmp.values())
    .map((e) => {
      const morning = morningByEmp.get(e.employeeId);
      const totalMorning = morning?.count || 0;
      const avgIn = morning
        ? minToTime(
            morning.clockIns.reduce((a, b) => a + b, 0) / morning.clockIns.length
          )
        : "--:--";
      const avgOut = morning
        ? minToTime(
            morning.clockOuts.reduce((a, b) => a + b, 0) /
              morning.clockOuts.length
          )
        : "--:--";

      return {
        ...e,
        totalMorningShifts: totalMorning,
        avgClockIn: avgIn,
        avgClockOut: avgOut,
      };
    })
    .filter((e) => e.totalPoints > 0)
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (a.avgClockIn !== b.avgClockIn)
        return a.avgClockIn.localeCompare(b.avgClockIn);
      return b.avgClockOut.localeCompare(a.avgClockOut);
    });

  return NextResponse.json({ leaderboard });
}
