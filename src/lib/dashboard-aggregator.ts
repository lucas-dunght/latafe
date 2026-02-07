import { prisma } from "./prisma";

export interface DashboardData {
  kpis: {
    totalEmployees: number;
    fullTimeCount: number;
    partTimeCount: number;
    lateThisMonth: number;
    lateLastMonth: number;
    lateChangePercent: number;
    penaltyFund: number;
    topExemplary: { name: string; points: number } | null;
    registrationStatus: { registered: number; total: number };
    scheduleStatus: string;
    totalPayroll: number;
    totalHours: number;
  };
  lateTrend: { week: string; count: number }[];
  hoursDistribution: { name: string; hours: number; type: string }[];
  exemplaryLeaderboard: {
    rank: number;
    name: string;
    points: number;
    totalShifts: number;
  }[];
  penaltyFundHistory: { month: string; amount: number }[];
}

export async function aggregateDashboard(): Promise<DashboardData> {
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonthEnd = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
    23,
    59,
    59
  );
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    0,
    23,
    59,
    59
  );

  // 1. Employee counts
  const employees = await prisma.employee.findMany({
    where: { isActive: true },
    select: { id: true, name: true, type: true },
  });
  const totalEmployees = employees.length;
  const fullTimeCount = employees.filter(
    (e) => e.type === "FULL_TIME" || e.type === "MANAGER"
  ).length;
  const partTimeCount = employees.filter((e) => e.type === "PART_TIME").length;

  // 2. Late counts
  const lateThisMonth = await prisma.attendanceRecord.count({
    where: {
      date: { gte: thisMonthStart, lte: thisMonthEnd },
      isLate: true,
    },
  });
  const lateLastMonth = await prisma.attendanceRecord.count({
    where: {
      date: { gte: lastMonthStart, lte: lastMonthEnd },
      isLate: true,
    },
  });
  const lateChangePercent =
    lateLastMonth > 0
      ? Math.round(((lateThisMonth - lateLastMonth) / lateLastMonth) * 100)
      : 0;

  // 3. Penalty fund
  const fund = await prisma.penaltyFund.findUnique({
    where: { month: thisMonthStart },
  });
  const penaltyFund = fund?.totalAmount ?? 0;

  // 4. Top exemplary
  const exemplaryPoints = await prisma.exemplaryPoint.findMany({
    where: { date: { gte: thisMonthStart, lte: thisMonthEnd } },
    include: { employee: { select: { name: true } } },
  });
  const pointsByEmp = new Map<string, { name: string; total: number }>();
  for (const p of exemplaryPoints) {
    if (!pointsByEmp.has(p.employeeId)) {
      pointsByEmp.set(p.employeeId, { name: p.employee.name, total: 0 });
    }
    pointsByEmp.get(p.employeeId)!.total += p.points;
  }
  const sortedExemplary = Array.from(pointsByEmp.values()).sort(
    (a, b) => b.total - a.total
  );
  const topExemplary =
    sortedExemplary.length > 0
      ? { name: sortedExemplary[0].name, points: sortedExemplary[0].total }
      : null;

  // 5. Registration status (next week)
  const nextWeekStart = getNextMonday();
  const registrations = await prisma.scheduleRegistration.findMany({
    where: { weekStart: nextWeekStart },
    select: { employeeId: true },
  });
  const registeredIds = new Set(registrations.map((r) => r.employeeId));

  // 6. Schedule status (this week)
  const thisWeekStart = getThisMonday();
  const schedule = await prisma.weeklySchedule.findUnique({
    where: { weekStart: thisWeekStart },
  });

  // 7. Payroll total
  const payrolls = await prisma.payroll.findMany({
    where: { month: thisMonthStart },
    select: { netPay: true },
  });
  const totalPayroll = payrolls.reduce((s, p) => s + p.netPay, 0);

  // 8. Total hours
  const attendanceAll = await prisma.attendanceRecord.findMany({
    where: { date: { gte: thisMonthStart, lte: thisMonthEnd } },
    select: { actualHours: true },
  });
  const totalHours = attendanceAll.reduce((s, a) => s + a.actualHours, 0);

  // 9. Late trend (4 weeks of current month)
  const lateTrend: { week: string; count: number }[] = [];
  for (let w = 0; w < 4; w++) {
    const wStart = new Date(
      thisMonthStart.getFullYear(),
      thisMonthStart.getMonth(),
      1 + w * 7
    );
    const wEnd = new Date(
      thisMonthStart.getFullYear(),
      thisMonthStart.getMonth(),
      Math.min(7 + w * 7, thisMonthEnd.getDate()),
      23,
      59,
      59
    );
    const count = await prisma.attendanceRecord.count({
      where: {
        date: { gte: wStart, lte: wEnd },
        isLate: true,
      },
    });
    lateTrend.push({ week: `T${w + 1}`, count });
  }

  // 10. Hours distribution by employee
  const hoursRecords = await prisma.attendanceRecord.findMany({
    where: { date: { gte: thisMonthStart, lte: thisMonthEnd } },
    select: { employeeId: true, actualHours: true },
  });
  const hoursByEmp = new Map<string, number>();
  for (const r of hoursRecords) {
    hoursByEmp.set(r.employeeId, (hoursByEmp.get(r.employeeId) || 0) + r.actualHours);
  }
  const hoursDistribution = employees
    .map((e) => ({
      name: e.name,
      hours: Math.round((hoursByEmp.get(e.id) || 0) * 10) / 10,
      type: e.type,
    }))
    .filter((e) => e.hours > 0)
    .sort((a, b) => b.hours - a.hours);

  // 11. Exemplary leaderboard (top 5)
  const morningRecords = await prisma.attendanceRecord.findMany({
    where: {
      date: { gte: thisMonthStart, lte: thisMonthEnd },
      assignedShift: "MORNING",
    },
    select: { employeeId: true },
  });
  const morningByEmp = new Map<string, number>();
  for (const r of morningRecords) {
    morningByEmp.set(r.employeeId, (morningByEmp.get(r.employeeId) || 0) + 1);
  }

  const exemplaryLeaderboard = sortedExemplary.slice(0, 5).map((e, i) => {
    const emp = employees.find((emp) => emp.name === e.name);
    return {
      rank: i + 1,
      name: e.name,
      points: e.total,
      totalShifts: emp ? morningByEmp.get(emp.id) || 0 : 0,
    };
  });

  // 12. Penalty fund history (6 months)
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const fundHistory = await prisma.penaltyFund.findMany({
    where: { month: { gte: sixMonthsAgo } },
    orderBy: { month: "asc" },
  });
  const penaltyFundHistory = fundHistory.map((f) => ({
    month: `T${new Date(f.month).getMonth() + 1}`,
    amount: f.totalAmount,
  }));

  return {
    kpis: {
      totalEmployees,
      fullTimeCount,
      partTimeCount,
      lateThisMonth,
      lateLastMonth,
      lateChangePercent,
      penaltyFund,
      topExemplary,
      registrationStatus: {
        registered: registeredIds.size,
        total: totalEmployees,
      },
      scheduleStatus: schedule?.status || "NONE",
      totalPayroll,
      totalHours: Math.round(totalHours * 10) / 10,
    },
    lateTrend,
    hoursDistribution,
    exemplaryLeaderboard,
    penaltyFundHistory,
  };
}

function getThisMonday(): Date {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  mon.setHours(0, 0, 0, 0);
  return mon;
}

function getNextMonday(): Date {
  const mon = getThisMonday();
  mon.setDate(mon.getDate() + 7);
  return mon;
}
