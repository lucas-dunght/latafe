import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculatePayroll } from "@/lib/payroll-engine";

// POST /api/payroll/adjustments — Add adjustment
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { payrollId, type, description, amount } = body;

    if (!payrollId || !type || !description || amount === undefined) {
      return NextResponse.json({ error: "Thiếu thông tin" }, { status: 400 });
    }

    const payroll = await prisma.payroll.findUnique({
      where: { id: payrollId },
      include: { employee: true },
    });

    if (!payroll) {
      return NextResponse.json({ error: "Payroll not found" }, { status: 404 });
    }

    // Create adjustment
    await prisma.payrollAdjustment.create({
      data: {
        payrollId,
        employeeId: payroll.employeeId,
        type,
        description,
        amount,
        createdBy: session.user.email || "boss",
      },
    });

    // Recalculate payroll
    const startOfMonth = new Date(payroll.month);
    const endOfMonth = new Date(
      startOfMonth.getFullYear(),
      startOfMonth.getMonth() + 1,
      0,
      23,
      59,
      59
    );

    const attendance = await prisma.attendanceRecord.findMany({
      where: {
        employeeId: payroll.employeeId,
        date: { gte: startOfMonth, lte: endOfMonth },
      },
    });

    const penalties = await prisma.penalty.findMany({
      where: { employeeId: payroll.employeeId, month: startOfMonth },
      include: { attendance: { select: { date: true, assignedShift: true } } },
    });

    const holidays = await prisma.holiday.findMany({
      where: { date: { gte: startOfMonth, lte: endOfMonth } },
    });

    const allAdjustments = await prisma.payrollAdjustment.findMany({
      where: { payrollId },
    });

    const result = calculatePayroll(
      payroll.employee,
      startOfMonth,
      attendance,
      penalties,
      holidays,
      allAdjustments
    );

    const pr = result.payroll;
    const updated = await prisma.payroll.update({
      where: { id: payrollId },
      data: {
        totalPenalty: pr.totalPenalty,
        totalBonus: pr.totalBonus,
        advancePaid: pr.advancePaid,
        grossPay: pr.grossPay,
        netPay: pr.netPay,
      },
      include: { employee: true, adjustments: true },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("Adjustment error:", error);
    return NextResponse.json({ error: "Lỗi thêm khoản điều chỉnh" }, { status: 500 });
  }
}
