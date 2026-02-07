/**
 * Payroll Engine — Calculate salary for employees
 *
 * FORMULA:
 * NET_PAY = normalPay + holidayPay + mealAllowance
 *         - latePenalty - otherPenalty + bonus - advance
 */

export interface PayrollEmployee {
  id: string;
  salaryRate: number;
  salaryRatio: number;
  mealAllowance: boolean;
  type: string; // FULL_TIME | PART_TIME | MANAGER
}

export interface PayrollAttendance {
  id: string;
  employeeId: string;
  date: Date;
  clockIn: string;
  clockOut: string;
  assignedShift: string;
  actualHours: number;
  isLate: boolean;
  lateMinutes: number;
  isEarlyBird: boolean;
  status: string;
}

export interface PayrollHoliday {
  date: Date;
  name: string;
  multiplier: number;
}

export interface PayrollPenalty {
  employeeId: string;
  lateCount: number;
  lateMinutes: number;
  penaltyAmount: number;
  attendance?: { date: Date; assignedShift: string } | null;
}

export interface PayrollAdjustmentInput {
  id: string;
  type: string; // PENALTY_OTHER | BONUS | ADVANCE
  description: string;
  amount: number;
  createdBy: string;
  createdAt: Date;
}

export interface DailyDetail {
  date: Date;
  shift: string;
  clockIn: string;
  clockOut: string;
  scheduledHours: number;
  actualHours: number;
  isLate: boolean;
  lateMinutes: number;
  isHoliday: boolean;
  holidayName?: string;
  holidayMultiplier?: number;
  isEarlyBird: boolean;
  isFullTimeDay: boolean;
  pay: number;
}

export interface LatePenaltyDetail {
  date: Date;
  shift: string;
  lateMinutes: number;
  lateCount: number;
  amount: number;
}

export interface AdjustmentDetail {
  id: string;
  description: string;
  amount: number;
  createdBy: string;
  createdAt: Date;
}

export interface PayrollBreakdown {
  dailyDetails: DailyDetail[];
  totalWorkingDays: number;
  totalHours: number;
  holidayHours: number;
  normalPay: number;
  holidayPay: number;
  grossBasePay: number;
  mealAllowanceDays: number;
  mealAllowanceRate: number;
  totalMealAllowance: number;
  latePenalties: LatePenaltyDetail[];
  totalLatePenalty: number;
  otherPenalties: AdjustmentDetail[];
  totalOtherPenalty: number;
  bonuses: AdjustmentDetail[];
  totalBonus: number;
  advances: AdjustmentDetail[];
  totalAdvance: number;
  grossPay: number;
  totalDeductions: number;
  netPay: number;
}

export interface PayrollResult {
  employeeId: string;
  month: Date;
  totalHours: number;
  totalWorkingDays: number;
  holidayHours: number;
  normalPay: number;
  holidayPay: number;
  mealAllowance: number;
  totalPenalty: number;
  totalBonus: number;
  advancePaid: number;
  grossPay: number;
  netPay: number;
}

export interface PayrollOutput {
  payroll: PayrollResult;
  breakdown: PayrollBreakdown;
}

const SHIFT_HOURS: Record<string, number> = {
  MORNING: 5,
  AFTERNOON: 5,
  EVENING: 5,
};

const MEAL_RATE = 25000; // 25,000đ per day

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/**
 * Calculate payroll for a single employee
 */
export function calculatePayroll(
  employee: PayrollEmployee,
  month: Date,
  attendanceRecords: PayrollAttendance[],
  penalties: PayrollPenalty[],
  holidays: PayrollHoliday[],
  adjustments: PayrollAdjustmentInput[]
): PayrollOutput {
  const dailyDetails: DailyDetail[] = [];
  let totalHours = 0;
  let holidayHours = 0;
  let normalPay = 0;
  let holidayPay = 0;

  // Group attendance by date to detect full-time days (≥8h)
  const byDate = new Map<string, { totalHours: number }>();
  for (const r of attendanceRecords) {
    if (r.status === "ABSENT") continue;
    const key = dateKey(new Date(r.date));
    if (!byDate.has(key)) byDate.set(key, { totalHours: 0 });
    byDate.get(key)!.totalHours += r.actualHours;
  }

  // Process each attendance record
  for (const record of attendanceRecords) {
    if (record.status === "ABSENT") continue;

    const recordDate = new Date(record.date);
    const holiday = holidays.find((h) => isSameDay(new Date(h.date), recordDate));
    const hourlyPay = employee.salaryRate * employee.salaryRatio;
    let pay: number;

    if (holiday) {
      pay = record.actualHours * hourlyPay * holiday.multiplier;
      holidayHours += record.actualHours;
      holidayPay += record.actualHours * hourlyPay * (holiday.multiplier - 1.0);
      normalPay += record.actualHours * hourlyPay;
    } else {
      pay = record.actualHours * hourlyPay;
      normalPay += pay;
    }

    totalHours += record.actualHours;

    const dayTotal = byDate.get(dateKey(recordDate))?.totalHours ?? 0;

    dailyDetails.push({
      date: recordDate,
      shift: record.assignedShift,
      clockIn: record.clockIn,
      clockOut: record.clockOut,
      scheduledHours: SHIFT_HOURS[record.assignedShift] || 5,
      actualHours: record.actualHours,
      isLate: record.isLate,
      lateMinutes: record.lateMinutes,
      isHoliday: !!holiday,
      holidayName: holiday?.name,
      holidayMultiplier: holiday?.multiplier,
      isEarlyBird: record.isEarlyBird,
      isFullTimeDay: dayTotal >= 8,
      pay: Math.round(pay),
    });
  }

  // Sort daily details by date
  dailyDetails.sort((a, b) => a.date.getTime() - b.date.getTime());

  const totalWorkingDays = new Set(
    dailyDetails.map((d) => dateKey(d.date))
  ).size;

  // Meal allowance (FT only, days with ≥8h)
  let mealAllowanceDays = 0;
  let totalMealAllowance = 0;

  if (
    employee.mealAllowance &&
    (employee.type === "FULL_TIME" || employee.type === "MANAGER")
  ) {
    for (const [, dayData] of byDate) {
      if (dayData.totalHours >= 8) mealAllowanceDays++;
    }
    totalMealAllowance = mealAllowanceDays * MEAL_RATE;
  }

  // Late penalties
  const empPenalties = penalties.filter((p) => p.employeeId === employee.id);
  const latePenalties: LatePenaltyDetail[] = empPenalties
    .sort((a, b) => a.lateCount - b.lateCount)
    .map((p) => ({
      date: p.attendance?.date ? new Date(p.attendance.date) : new Date(),
      shift: p.attendance?.assignedShift ?? "MORNING",
      lateMinutes: p.lateMinutes,
      lateCount: p.lateCount,
      amount: p.penaltyAmount,
    }));
  const totalLatePenalty = latePenalties.reduce((s, p) => s + p.amount, 0);

  // Other adjustments
  const otherPenalties: AdjustmentDetail[] = adjustments
    .filter((a) => a.type === "PENALTY_OTHER")
    .map((a) => ({
      id: a.id,
      description: a.description,
      amount: a.amount,
      createdBy: a.createdBy,
      createdAt: a.createdAt,
    }));
  const totalOtherPenalty = otherPenalties.reduce((s, p) => s + p.amount, 0);

  const bonuses: AdjustmentDetail[] = adjustments
    .filter((a) => a.type === "BONUS")
    .map((a) => ({
      id: a.id,
      description: a.description,
      amount: a.amount,
      createdBy: a.createdBy,
      createdAt: a.createdAt,
    }));
  const totalBonus = bonuses.reduce((s, b) => s + b.amount, 0);

  const advances: AdjustmentDetail[] = adjustments
    .filter((a) => a.type === "ADVANCE")
    .map((a) => ({
      id: a.id,
      description: a.description,
      amount: a.amount,
      createdBy: a.createdBy,
      createdAt: a.createdAt,
    }));
  const totalAdvance = advances.reduce((s, a) => s + a.amount, 0);

  // Final calculation
  const grossBasePay = Math.round(normalPay + holidayPay);
  const grossPay = grossBasePay + totalMealAllowance + totalBonus;
  const totalDeductions = totalLatePenalty + totalOtherPenalty + totalAdvance;
  const netPay = grossPay - totalDeductions;

  return {
    payroll: {
      employeeId: employee.id,
      month,
      totalHours,
      totalWorkingDays,
      holidayHours,
      normalPay: Math.round(normalPay),
      holidayPay: Math.round(holidayPay),
      mealAllowance: totalMealAllowance,
      totalPenalty: totalLatePenalty + totalOtherPenalty,
      totalBonus,
      advancePaid: totalAdvance,
      grossPay: Math.round(grossPay),
      netPay: Math.round(netPay),
    },
    breakdown: {
      dailyDetails,
      totalWorkingDays,
      totalHours,
      holidayHours,
      normalPay: Math.round(normalPay),
      holidayPay: Math.round(holidayPay),
      grossBasePay,
      mealAllowanceDays,
      mealAllowanceRate: MEAL_RATE,
      totalMealAllowance,
      latePenalties,
      totalLatePenalty,
      otherPenalties,
      totalOtherPenalty,
      bonuses,
      totalBonus,
      advances,
      totalAdvance,
      grossPay: Math.round(grossPay),
      totalDeductions,
      netPay: Math.round(netPay),
    },
  };
}
