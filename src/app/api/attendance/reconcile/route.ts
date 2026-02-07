import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reconcile } from "@/lib/attendance-reconciler";

// POST /api/attendance/reconcile — Reconcile parsed records with schedule
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { month, records } = body;

    if (!month || !records || records.length === 0) {
      return NextResponse.json(
        { error: "Thiếu dữ liệu" },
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
      0
    );

    // Fetch all employees
    const employees = await prisma.employee.findMany({
      where: { isActive: true },
      select: { id: true, employeeCode: true, name: true },
    });

    // Fetch all approved schedule assignments for the month
    // We need to find all weekly schedules that overlap with this month
    const schedules = await prisma.weeklySchedule.findMany({
      where: {
        weekStart: { gte: startOfMonth, lte: endOfMonth },
        status: { in: ["APPROVED", "LOCKED"] },
      },
      include: {
        assignments: {
          include: {
            employee: {
              select: { employeeCode: true },
            },
          },
        },
      },
    });

    const allAssignments = schedules.flatMap((s) => s.assignments);

    // Parse dates in records
    const parsedRecords = records.map(
      (r: { date: string; employeeCode: string; employeeName: string; clockIn: string | null; clockOut: string | null }) => ({
        ...r,
        date: new Date(r.date),
      })
    );

    // Reconcile
    const result = reconcile({
      records: parsedRecords,
      assignments: allAssignments,
      employees,
    });

    // Save to database (upsert by employee + date + shift)
    let savedCount = 0;
    for (const record of result.attendanceRecords) {
      await prisma.attendanceRecord.upsert({
        where: {
          employeeId_date_assignedShift: {
            employeeId: record.employeeId,
            date: record.date,
            assignedShift: record.assignedShift as "MORNING" | "AFTERNOON" | "EVENING",
          },
        },
        create: {
          employeeId: record.employeeId,
          date: record.date,
          clockIn: record.clockIn,
          clockOut: record.clockOut,
          assignedShift: record.assignedShift as "MORNING" | "AFTERNOON" | "EVENING",
          shiftStart: record.shiftStart,
          shiftEnd: record.shiftEnd,
          actualHours: record.actualHours,
          isLate: record.isLate,
          lateMinutes: record.lateMinutes,
          isEarlyBird: record.isEarlyBird,
          status: record.status as "NORMAL" | "LATE" | "ABSENT",
        },
        update: {
          clockIn: record.clockIn,
          clockOut: record.clockOut,
          shiftStart: record.shiftStart,
          shiftEnd: record.shiftEnd,
          actualHours: record.actualHours,
          isLate: record.isLate,
          lateMinutes: record.lateMinutes,
          isEarlyBird: record.isEarlyBird,
          status: record.status as "NORMAL" | "LATE" | "ABSENT",
        },
      });
      savedCount++;
    }

    // Also create ABSENT records for assignments with no attendance
    for (const disc of result.discrepancies) {
      if (disc.type === "NO_ATTENDANCE" && disc.employeeCode && disc.shift) {
        const emp = employees.find(
          (e) => e.employeeCode === disc.employeeCode
        );
        if (!emp) continue;

        // We can't easily determine exact date from discrepancy without more info
        // Absences are flagged as discrepancies for Boss to review
      }
    }

    return NextResponse.json({
      saved: savedCount,
      summary: result.summary,
      discrepancies: result.discrepancies,
    });
  } catch (error) {
    console.error("Reconcile error:", error);
    return NextResponse.json(
      { error: "Lỗi đối chiếu" },
      { status: 500 }
    );
  }
}
