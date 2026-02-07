import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculatePayroll } from "@/lib/payroll-engine";
import { sendNotification } from "@/lib/notification-sender";
import { formatCurrency } from "@/lib/constants";

// GET /api/payroll/[id] — Detail with breakdown
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const payroll = await prisma.payroll.findUnique({
    where: { id },
    include: {
      employee: true,
      adjustments: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!payroll) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (
    session.user.role !== "BOSS" &&
    payroll.employeeId !== session.user.employeeId
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Recalculate breakdown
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
    orderBy: { date: "asc" },
  });

  const penalties = await prisma.penalty.findMany({
    where: { employeeId: payroll.employeeId, month: startOfMonth },
    include: { attendance: { select: { date: true, assignedShift: true } } },
  });

  const holidays = await prisma.holiday.findMany({
    where: { date: { gte: startOfMonth, lte: endOfMonth } },
  });

  const result = calculatePayroll(
    payroll.employee,
    startOfMonth,
    attendance,
    penalties,
    holidays,
    payroll.adjustments
  );

  return NextResponse.json({
    payroll,
    employee: payroll.employee,
    breakdown: result.breakdown,
    adjustments: payroll.adjustments,
  });
}

// PUT /api/payroll/[id] — Confirm/reset payroll
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data: any = {};
  if (body.status === "CONFIRMED") {
    data.status = "CONFIRMED";
    data.confirmedBy = session.user.email;
    data.confirmedAt = new Date();
  } else if (body.status === "DRAFT") {
    data.status = "DRAFT";
    data.confirmedBy = null;
    data.confirmedAt = null;
  }

  const updated = await prisma.payroll.update({
    where: { id },
    data,
    include: { employee: { select: { id: true, name: true } } },
  });

  // Send notification when confirmed
  if (body.status === "CONFIRMED") {
    const monthDate = new Date(updated.month);
    const monthLabel = `${(monthDate.getMonth() + 1).toString().padStart(2, "0")}/${monthDate.getFullYear()}`;
    const deductions = updated.totalPenalty + updated.advancePaid;

    sendNotification({
      employeeId: updated.employeeId,
      type: "PAYROLL_CONFIRMED",
      data: {
        monthLabel,
        grossPayFormatted: `${formatCurrency(updated.grossPay)}đ`,
        deductionsFormatted: `${formatCurrency(deductions)}đ`,
        netPayFormatted: `${formatCurrency(updated.netPay)}đ`,
      },
    }).catch(console.error);
  }

  return NextResponse.json({ data: updated });
}
