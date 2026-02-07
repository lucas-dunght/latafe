import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculatePayroll } from "@/lib/payroll-engine";

// POST /api/payroll/calculate
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { month } = body;
    if (!month) {
      return NextResponse.json({ error: "month is required" }, { status: 400 });
    }

    const monthDate = new Date(month);
    const startOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59);

    // Check if any confirmed payroll exists
    const confirmedCount = await prisma.payroll.count({
      where: { month: startOfMonth, status: "CONFIRMED" },
    });
    if (confirmedCount > 0) {
      return NextResponse.json(
        { error: "Lương tháng này đã xác nhận. Hủy xác nhận trước khi tính lại." },
        { status: 400 }
      );
    }

    // Fetch employees
    const employees = await prisma.employee.findMany({
      where: { isActive: true },
      select: {
        id: true,
        salaryRate: true,
        salaryRatio: true,
        mealAllowance: true,
        type: true,
        employeeCode: true,
        name: true,
      },
    });

    // Fetch attendance
    const attendance = await prisma.attendanceRecord.findMany({
      where: { date: { gte: startOfMonth, lte: endOfMonth } },
    });

    // Fetch penalties
    const penalties = await prisma.penalty.findMany({
      where: { month: startOfMonth },
      include: { attendance: { select: { date: true, assignedShift: true } } },
    });

    // Fetch holidays
    const holidays = await prisma.holiday.findMany({
      where: { date: { gte: startOfMonth, lte: endOfMonth } },
    });

    // Fetch existing adjustments
    const existingPayrolls = await prisma.payroll.findMany({
      where: { month: startOfMonth },
      select: { id: true, employeeId: true },
    });
    const payrollIdMap = new Map(existingPayrolls.map((p) => [p.employeeId, p.id]));

    let totalNetPay = 0;

    for (const emp of employees) {
      const empAttendance = attendance.filter((a) => a.employeeId === emp.id);
      const empPenalties = penalties.filter((p) => p.employeeId === emp.id);

      // Get existing adjustments
      const payrollId = payrollIdMap.get(emp.id);
      const adjustments = payrollId
        ? await prisma.payrollAdjustment.findMany({
            where: { payrollId },
          })
        : [];

      const result = calculatePayroll(
        emp,
        startOfMonth,
        empAttendance,
        empPenalties,
        holidays,
        adjustments
      );

      const pr = result.payroll;

      // Upsert payroll
      await prisma.payroll.upsert({
        where: {
          employeeId_month: { employeeId: emp.id, month: startOfMonth },
        },
        create: {
          employeeId: emp.id,
          month: startOfMonth,
          totalHours: pr.totalHours,
          totalWorkingDays: pr.totalWorkingDays,
          holidayHours: pr.holidayHours,
          normalPay: pr.normalPay,
          holidayPay: pr.holidayPay,
          mealAllowance: pr.mealAllowance,
          totalPenalty: pr.totalPenalty,
          totalBonus: pr.totalBonus,
          advancePaid: pr.advancePaid,
          grossPay: pr.grossPay,
          netPay: pr.netPay,
          status: "DRAFT",
        },
        update: {
          totalHours: pr.totalHours,
          totalWorkingDays: pr.totalWorkingDays,
          holidayHours: pr.holidayHours,
          normalPay: pr.normalPay,
          holidayPay: pr.holidayPay,
          mealAllowance: pr.mealAllowance,
          totalPenalty: pr.totalPenalty,
          totalBonus: pr.totalBonus,
          advancePaid: pr.advancePaid,
          grossPay: pr.grossPay,
          netPay: pr.netPay,
        },
      });

      totalNetPay += pr.netPay;
    }

    return NextResponse.json({
      calculated: employees.length,
      totalNetPay,
    });
  } catch (error) {
    console.error("Payroll calculate error:", error);
    return NextResponse.json({ error: "Lỗi tính lương" }, { status: 500 });
  }
}
