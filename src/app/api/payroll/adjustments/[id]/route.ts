import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// DELETE /api/payroll/adjustments/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const adj = await prisma.payrollAdjustment.findUnique({ where: { id } });
  if (!adj) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.payrollAdjustment.delete({ where: { id } });

  // Recalculate parent payroll net amounts
  const payroll = await prisma.payroll.findUnique({
    where: { id: adj.payrollId },
    include: { adjustments: true },
  });

  if (payroll) {
    const otherPenalty = payroll.adjustments
      .filter((a) => a.type === "PENALTY_OTHER")
      .reduce((s, a) => s + a.amount, 0);
    const bonus = payroll.adjustments
      .filter((a) => a.type === "BONUS")
      .reduce((s, a) => s + a.amount, 0);
    const advance = payroll.adjustments
      .filter((a) => a.type === "ADVANCE")
      .reduce((s, a) => s + a.amount, 0);

    // Recalc: latePenalty is totalPenalty - otherPenalty (from old data)
    const latePenalty = payroll.totalPenalty - otherPenalty;
    const newTotalPenalty = latePenalty + otherPenalty;
    const grossPay =
      payroll.normalPay +
      payroll.holidayPay +
      payroll.mealAllowance +
      bonus;
    const netPay = grossPay - newTotalPenalty - advance;

    await prisma.payroll.update({
      where: { id: payroll.id },
      data: {
        totalPenalty: newTotalPenalty,
        totalBonus: bonus,
        advancePaid: advance,
        grossPay,
        netPay,
      },
    });
  }

  return NextResponse.json({ success: true });
}
