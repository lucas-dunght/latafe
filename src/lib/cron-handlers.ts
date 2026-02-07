/**
 * Cron Job Handlers
 * Called by /api/cron/* endpoints
 */

import { prisma } from "./prisma";
import { sendNotification, sendBulkNotification } from "./notification-sender";
import { formatCurrency } from "./constants";

function getNextMonday(): Date {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? 1 : 8 - day;
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  mon.setHours(0, 0, 0, 0);
  return mon;
}

function getThisMonday(): Date {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  mon.setHours(0, 0, 0, 0);
  return mon;
}

function formatWeekRange(weekStart: Date): string {
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  return `${weekStart.getDate().toString().padStart(2, "0")}/${(weekStart.getMonth() + 1).toString().padStart(2, "0")} - ${end.getDate().toString().padStart(2, "0")}/${(end.getMonth() + 1).toString().padStart(2, "0")}`;
}

/**
 * Cron 1: Registration Remind (Saturday 12:00 VN)
 * Remind employees who haven't registered for next week
 */
export async function handleRegistrationRemind(): Promise<{ reminded: number }> {
  const nextWeek = getNextMonday();
  const weekRange = formatWeekRange(nextWeek);

  // Get all active employees
  const activeEmployees = await prisma.employee.findMany({
    where: { isActive: true },
    select: { id: true },
  });

  // Get registered employees
  const registrations = await prisma.scheduleRegistration.findMany({
    where: { weekStart: nextWeek },
    select: { employeeId: true },
  });
  const registeredIds = new Set(registrations.map((r) => r.employeeId));

  // Find unregistered
  const unregistered = activeEmployees.filter((e) => !registeredIds.has(e.id));

  if (unregistered.length === 0) return { reminded: 0 };

  const result = await sendBulkNotification({
    employeeIds: unregistered.map((e) => e.id),
    type: "REGISTRATION_REMIND",
    data: {
      weekRange,
      deadline: "18:00 Thứ 7",
      hoursLeft: 6,
    },
  });

  return { reminded: result.sent };
}

/**
 * Cron 2: Registration Lock (Saturday 18:00 VN)
 * Lock registrations and open next week
 */
export async function handleRegistrationLock(): Promise<{
  locked: boolean;
  nextOpened: boolean;
}> {
  const nextWeek = getNextMonday();
  const weekRange = formatWeekRange(nextWeek);

  // Get all active employee IDs
  const activeEmployees = await prisma.employee.findMany({
    where: { isActive: true },
    select: { id: true },
  });
  const empIds = activeEmployees.map((e) => e.id);

  // Send lock notification
  await sendBulkNotification({
    employeeIds: empIds,
    type: "REGISTRATION_LOCKED",
    data: { weekRange },
  });

  // Open registration for the FOLLOWING week
  const followingWeek = new Date(nextWeek);
  followingWeek.setDate(followingWeek.getDate() + 7);
  const followingRange = formatWeekRange(followingWeek);

  await sendBulkNotification({
    employeeIds: empIds,
    type: "REGISTRATION_OPEN",
    data: {
      weekRange: followingRange,
      deadline: "18:00 Thứ 7",
    },
  });

  return { locked: true, nextOpened: true };
}

/**
 * Cron 3: Schedule Lock (Monday 07:00 VN)
 * Lock the current week's schedule
 */
export async function handleScheduleLock(): Promise<{ status: string }> {
  const thisWeek = getThisMonday();

  const schedule = await prisma.weeklySchedule.findUnique({
    where: { weekStart: thisWeek },
  });

  if (!schedule) {
    return { status: "NO_SCHEDULE" };
  }

  if (schedule.status === "APPROVED") {
    await prisma.weeklySchedule.update({
      where: { id: schedule.id },
      data: { status: "LOCKED" },
    });
    return { status: "LOCKED" };
  }

  if (schedule.status === "DRAFT") {
    // Warn boss (find boss via User model)
    const bossUser = await prisma.user.findFirst({
      where: { role: "BOSS" },
      select: { employeeId: true },
    });
    const boss = bossUser?.employeeId ? { id: bossUser.employeeId } : null;
    if (boss) {
      await sendNotification({
        employeeId: boss.id,
        type: "REGISTRATION_REMIND",
        data: {
          weekRange: formatWeekRange(thisWeek),
          deadline: "Ngay bây giờ",
          hoursLeft: 0,
        },
      });
    }
    return { status: "DRAFT_WARNING_SENT" };
  }

  return { status: schedule.status };
}

/**
 * Cron 4: Monthly Summary (1st of month, 09:00 VN)
 * Summarize previous month for all employees
 */
export async function handleMonthlySummary(): Promise<{ summarized: number }> {
  const now = new Date();
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    0,
    23,
    59,
    59
  );
  const monthLabel = `${(prevMonthStart.getMonth() + 1).toString().padStart(2, "0")}/${prevMonthStart.getFullYear()}`;

  const employees = await prisma.employee.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  });

  let summarized = 0;

  for (const emp of employees) {
    // Get stats
    const attendance = await prisma.attendanceRecord.findMany({
      where: {
        employeeId: emp.id,
        date: { gte: prevMonthStart, lte: prevMonthEnd },
      },
    });

    const totalShifts = attendance.length;
    const totalHours = attendance.reduce((s, a) => s + a.actualHours, 0);
    const lateCount = attendance.filter((a) => a.isLate).length;

    const exemplary = await prisma.exemplaryPoint.findMany({
      where: {
        employeeId: emp.id,
        date: { gte: prevMonthStart, lte: prevMonthEnd },
      },
    });
    const exemplaryPoints = exemplary.reduce((s, e) => s + e.points, 0);

    const payroll = await prisma.payroll.findFirst({
      where: { employeeId: emp.id, month: prevMonthStart },
    });

    await sendNotification({
      employeeId: emp.id,
      type: "MONTHLY_SUMMARY",
      data: {
        monthLabel,
        totalShifts,
        totalHours: totalHours.toFixed(1),
        lateCount,
        exemplaryPoints,
        netPayFormatted: payroll
          ? `${formatCurrency(payroll.netPay)}đ`
          : "Chưa tính",
      },
    });
    summarized++;

    await new Promise((r) => setTimeout(r, 100));
  }

  // Exemplary awards — top 2
  const exemplaryAll = await prisma.exemplaryPoint.findMany({
    where: { date: { gte: prevMonthStart, lte: prevMonthEnd } },
    include: { employee: { select: { id: true, name: true } } },
  });

  const byEmp = new Map<string, { name: string; id: string; points: number }>();
  for (const p of exemplaryAll) {
    if (!byEmp.has(p.employeeId)) {
      byEmp.set(p.employeeId, {
        name: p.employee.name,
        id: p.employeeId,
        points: 0,
      });
    }
    byEmp.get(p.employeeId)!.points += p.points;
  }
  const sortedEx = Array.from(byEmp.values()).sort(
    (a, b) => b.points - a.points
  );

  const rankTitles = ["Top 1", "Top 2"];
  const reward = "1 ly đồ uống miễn phí";
  for (let i = 0; i < Math.min(2, sortedEx.length); i++) {
    await sendNotification({
      employeeId: sortedEx[i].id,
      type: "EXEMPLARY_AWARD",
      data: {
        employeeName: sortedEx[i].name,
        rankTitle: rankTitles[i],
        monthLabel,
        points: sortedEx[i].points,
        reward,
      },
    });
  }

  // Fund top contributor
  const fund = await prisma.penaltyFund.findUnique({
    where: { month: prevMonthStart },
  });
  if (fund?.topContributorId) {
    const topEmp = await prisma.employee.findUnique({
      where: { id: fund.topContributorId },
      select: { name: true },
    });
    await sendNotification({
      employeeId: fund.topContributorId,
      type: "FUND_TOP_CONTRIBUTOR",
      data: {
        monthLabel,
        amountFormatted: `${formatCurrency(fund.totalAmount)}đ`,
        employeeName: topEmp?.name || "",
      },
    });
  }

  return { summarized };
}
