import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/penalties/fund — Get penalty fund for a month + history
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

  // Current month fund
  const fund = await prisma.penaltyFund.findUnique({
    where: { month: startOfMonth },
  });

  // Top contributor details
  let topContributor = null;
  if (fund?.topContributorId) {
    const emp = await prisma.employee.findUnique({
      where: { id: fund.topContributorId },
      select: { id: true, name: true, employeeCode: true },
    });

    // Get their total penalty count for context
    const penalties = await prisma.penalty.findMany({
      where: {
        employeeId: fund.topContributorId,
        month: startOfMonth,
      },
    });

    topContributor = {
      ...emp,
      lateCount: penalties.length,
      totalPenalty: penalties.reduce((s, p) => s + p.penaltyAmount, 0),
    };
  }

  // Contributions by employee for this month
  const penalties = await prisma.penalty.findMany({
    where: {
      month: startOfMonth,
      penaltyAmount: { gt: 0 },
    },
    include: {
      employee: {
        select: { id: true, name: true, employeeCode: true },
      },
    },
  });

  const contributionMap = new Map<
    string,
    { employeeId: string; name: string; total: number }
  >();
  for (const p of penalties) {
    if (!contributionMap.has(p.employeeId)) {
      contributionMap.set(p.employeeId, {
        employeeId: p.employeeId,
        name: p.employee.name,
        total: 0,
      });
    }
    contributionMap.get(p.employeeId)!.total += p.penaltyAmount;
  }
  const contributions = Array.from(contributionMap.values()).sort(
    (a, b) => b.total - a.total
  );

  // History (last 6 months)
  const sixMonthsAgo = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth() - 5,
    1
  );
  const history = await prisma.penaltyFund.findMany({
    where: {
      month: { gte: sixMonthsAgo },
    },
    orderBy: { month: "desc" },
  });

  return NextResponse.json({
    fund: fund || { totalAmount: 0, topContributorId: null },
    topContributor,
    contributions,
    history,
  });
}
