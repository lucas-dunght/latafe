import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/payroll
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
  const startOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = { month: startOfMonth };

  if (session.user.role !== "BOSS") {
    where.employeeId = session.user.employeeId;
  }

  const payrolls = await prisma.payroll.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          name: true,
          employeeCode: true,
          type: true,
          status: true,
          salaryRate: true,
          salaryRatio: true,
        },
      },
    },
    orderBy: { employee: { employeeCode: "asc" } },
  });

  const summary = {
    totalEmployees: payrolls.length,
    totalGrossPay: payrolls.reduce((s, p) => s + p.grossPay, 0),
    totalNetPay: payrolls.reduce((s, p) => s + p.netPay, 0),
    totalMealAllowance: payrolls.reduce((s, p) => s + p.mealAllowance, 0),
    totalPenalties: payrolls.reduce((s, p) => s + p.totalPenalty, 0),
    totalBonuses: payrolls.reduce((s, p) => s + p.totalBonus, 0),
    totalAdvances: payrolls.reduce((s, p) => s + p.advancePaid, 0),
    totalHours: payrolls.reduce((s, p) => s + p.totalHours, 0),
  };

  return NextResponse.json({ payrolls, summary });
}
