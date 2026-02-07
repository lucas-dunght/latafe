import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWeekStart } from "@/lib/week-utils";

// GET /api/schedule — Get schedule for a week
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const weekStartParam = searchParams.get("weekStart");
  const statusFilter = searchParams.get("status");

  if (!weekStartParam) {
    return NextResponse.json(
      { error: "weekStart is required" },
      { status: 400 }
    );
  }

  const weekStart = getWeekStart(new Date(weekStartParam));

  const where: Record<string, unknown> = { weekStart };
  if (statusFilter) {
    where.status = statusFilter;
  }

  const schedule = await prisma.weeklySchedule.findFirst({
    where,
    include: {
      assignments: {
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              type: true,
              employeeCode: true,
            },
          },
        },
        orderBy: [{ dayOfWeek: "asc" }, { shift: "asc" }],
      },
    },
  });

  // For employees: filter to only show their assignments
  if (schedule && session.user.role !== "BOSS" && session.user.employeeId) {
    // Still return full schedule but mark which are "mine"
    const myAssignments = schedule.assignments.filter(
      (a) => a.employeeId === session.user.employeeId
    );
    return NextResponse.json({
      schedule: {
        ...schedule,
        myAssignments,
      },
    });
  }

  return NextResponse.json({ schedule });
}
