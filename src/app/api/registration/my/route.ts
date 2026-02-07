import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWeekStart } from "@/lib/week-utils";

// GET /api/registration/my — Get current employee's registrations
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user.employeeId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const weekStartParam = searchParams.get("weekStart");
  if (!weekStartParam) {
    return NextResponse.json(
      { error: "weekStart is required" },
      { status: 400 }
    );
  }

  const weekStart = getWeekStart(new Date(weekStartParam));

  const registrations = await prisma.scheduleRegistration.findMany({
    where: {
      employeeId: session.user.employeeId,
      weekStart,
    },
    orderBy: { dayOfWeek: "asc" },
  });

  return NextResponse.json({ data: registrations });
}
