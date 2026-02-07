import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWeekStart, formatWeekRange } from "@/lib/week-utils";

// POST /api/registration/remind — Send reminders to unregistered employees
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const weekStart = getWeekStart(new Date(body.weekStart));
  const targetIds: string[] | undefined = body.employeeIds;

  // Find employees who haven't registered
  const allEmployees = await prisma.employee.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  });

  const registered = await prisma.scheduleRegistration.findMany({
    where: { weekStart },
    select: { employeeId: true },
  });

  const registeredIds = new Set(registered.map((r) => r.employeeId));
  const unregistered = allEmployees.filter(
    (e) =>
      !registeredIds.has(e.id) &&
      (!targetIds || targetIds.includes(e.id))
  );

  // Create notification records (actual sending in Phase 5)
  const weekRange = formatWeekRange(weekStart);
  const notifications = [];
  for (const emp of unregistered) {
    const notification = await prisma.notification.create({
      data: {
        employeeId: emp.id,
        channel: "BOTH",
        type: "REGISTRATION_REMIND",
        title: "Nhắc nhở đăng ký lịch",
        message: `Bạn chưa đăng ký lịch tuần ${weekRange}. Vui lòng đăng ký trước deadline.`,
        status: "PENDING",
      },
    });
    notifications.push(notification);
  }

  return NextResponse.json({
    reminded: unregistered.map((e) => e.name),
    count: unregistered.length,
  });
}
