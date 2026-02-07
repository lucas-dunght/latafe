import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// PUT /api/penalties/[id] — Boss override penalty amount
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

  const penalty = await prisma.penalty.findUnique({ where: { id } });
  if (!penalty) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.penalty.update({
    where: { id },
    data: {
      penaltyAmount: body.penaltyAmount ?? undefined,
    },
    include: {
      employee: {
        select: { id: true, name: true, employeeCode: true },
      },
    },
  });

  // Recalculate fund for this month
  const monthStart = new Date(
    penalty.month.getFullYear(),
    penalty.month.getMonth(),
    1
  );
  const allPenalties = await prisma.penalty.findMany({
    where: { month: monthStart },
  });
  const newTotal = allPenalties.reduce((s, p) => s + p.penaltyAmount, 0);

  await prisma.penaltyFund.upsert({
    where: { month: monthStart },
    create: { month: monthStart, totalAmount: newTotal },
    update: { totalAmount: newTotal },
  });

  return NextResponse.json({ data: updated });
}
