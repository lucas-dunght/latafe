import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWeekStart } from "@/lib/week-utils";

// POST /api/registration/lock — Lock registrations for a week
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const weekStart = getWeekStart(new Date(body.weekStart));

  const result = await prisma.scheduleRegistration.updateMany({
    where: { weekStart },
    data: { isLocked: true },
  });

  return NextResponse.json({ locked: true, count: result.count });
}
