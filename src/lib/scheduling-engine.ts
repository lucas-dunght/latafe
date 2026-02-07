import { DAYS_OF_WEEK, SHIFT_PERIODS, DAY_LABELS, SHIFTS } from "./week-utils";
import type { DayOfWeek, ShiftPeriod } from "./week-utils";

// ─── TYPES ───

export interface RegistrationInput {
  employeeId: string;
  employeeName: string;
  employeeType: string;
  dayOfWeek: DayOfWeek;
  shiftType: "OR" | "AND";
  shifts: ShiftPeriod[];
  submittedAt: Date;
}

export interface EmployeeInput {
  id: string;
  name: string;
  type: string;
}

export interface SchedulingConfig {
  employeesPerShift: number;
  minDaysOff: number;
  maxDaysOff: number;
}

export interface AssignmentOutput {
  employeeId: string;
  employeeName: string;
  dayOfWeek: DayOfWeek;
  shift: ShiftPeriod;
  isPeakExtra: boolean;
  peakStartTime?: string;
  peakEndTime?: string;
}

export interface Conflict {
  type: "UNDERSTAFFED" | "NO_DAY_OFF" | "UNBALANCED" | "UNFULFILLED_WISH";
  message: string;
  dayOfWeek?: DayOfWeek;
  shift?: ShiftPeriod;
  employeeId?: string;
}

export interface Warning {
  type: "LOW_REGISTRATION" | "EMPLOYEE_OVERLOADED";
  message: string;
}

export interface SchedulingStats {
  totalAssignments: number;
  employeeShiftCounts: { employeeId: string; name: string; count: number }[];
  fulfillmentRate: number;
}

export interface SchedulingOutput {
  assignments: AssignmentOutput[];
  conflicts: Conflict[];
  warnings: Warning[];
  stats: SchedulingStats;
}

// ─── ALGORITHM ───

export function autoSchedule(
  registrations: RegistrationInput[],
  employees: EmployeeInput[],
  config: SchedulingConfig = {
    employeesPerShift: 2,
    minDaysOff: 1,
    maxDaysOff: 2,
  }
): SchedulingOutput {
  const assignments: AssignmentOutput[] = [];
  const conflicts: Conflict[] = [];
  const warnings: Warning[] = [];

  if (registrations.length === 0) {
    warnings.push({
      type: "LOW_REGISTRATION",
      message: "Chưa có đăng ký nào cho tuần này",
    });
    return {
      assignments: [],
      conflicts: [],
      warnings,
      stats: {
        totalAssignments: 0,
        employeeShiftCounts: [],
        fulfillmentRate: 0,
      },
    };
  }

  // Track employee state
  const tracker = new Map<
    string,
    {
      name: string;
      assignedShifts: number;
      workedDays: Set<DayOfWeek>;
      orUsedDays: Set<DayOfWeek>; // Track OR allocation per day
    }
  >();

  for (const emp of employees) {
    tracker.set(emp.id, {
      name: emp.name,
      assignedShifts: 0,
      workedDays: new Set(),
      orUsedDays: new Set(),
    });
  }

  // Track slot fill: day_shift -> count
  const slotCount = new Map<string, number>();
  const slotKey = (d: DayOfWeek, s: ShiftPeriod) => `${d}_${s}`;

  function getSlotCount(d: DayOfWeek, s: ShiftPeriod): number {
    return slotCount.get(slotKey(d, s)) || 0;
  }

  function addAssignment(
    empId: string,
    empName: string,
    day: DayOfWeek,
    shift: ShiftPeriod,
    isPeak = false
  ) {
    assignments.push({
      employeeId: empId,
      employeeName: empName,
      dayOfWeek: day,
      shift,
      isPeakExtra: isPeak,
    });
    const key = slotKey(day, shift);
    slotCount.set(key, (slotCount.get(key) || 0) + 1);

    const t = tracker.get(empId);
    if (t && !isPeak) {
      t.assignedShifts++;
      t.workedDays.add(day);
    }
  }

  function isAlreadyAssigned(empId: string, day: DayOfWeek, shift: ShiftPeriod): boolean {
    return assignments.some(
      (a) => a.employeeId === empId && a.dayOfWeek === day && a.shift === shift && !a.isPeakExtra
    );
  }

  function canWorkDay(empId: string, day: DayOfWeek): boolean {
    const t = tracker.get(empId);
    if (!t) return false;
    // Check if adding this day would leave less than minDaysOff
    const potentialDays = new Set(t.workedDays);
    potentialDays.add(day);
    return 7 - potentialDays.size >= config.minDaysOff;
  }

  // Sort registrations by submittedAt ASC (earlier = higher priority)
  const sorted = [...registrations].sort(
    (a, b) => a.submittedAt.getTime() - b.submittedAt.getTime()
  );

  // Group by employee+day
  const regByEmpDay = new Map<string, RegistrationInput>();
  for (const reg of sorted) {
    const key = `${reg.employeeId}_${reg.dayOfWeek}`;
    if (!regByEmpDay.has(key)) {
      regByEmpDay.set(key, reg);
    }
  }

  // ═══ STEP 2: ASSIGN "AND" REGISTRATIONS FIRST ═══
  const andRegs = sorted.filter((r) => r.shiftType === "AND");

  for (const reg of andRegs) {
    for (const shift of reg.shifts) {
      if (
        getSlotCount(reg.dayOfWeek, shift) < config.employeesPerShift &&
        canWorkDay(reg.employeeId, reg.dayOfWeek) &&
        !isAlreadyAssigned(reg.employeeId, reg.dayOfWeek, shift)
      ) {
        addAssignment(
          reg.employeeId,
          reg.employeeName,
          reg.dayOfWeek,
          shift
        );
      }
    }
  }

  // ═══ STEP 3: ASSIGN "OR" REGISTRATIONS (GREEDY) ═══

  // Build list of all slots that still need filling
  type SlotInfo = { day: DayOfWeek; shift: ShiftPeriod };
  const allSlots: SlotInfo[] = [];
  for (const day of DAYS_OF_WEEK) {
    for (const shift of SHIFT_PERIODS) {
      allSlots.push({ day, shift });
    }
  }

  // Sort slots by fewest OR candidates (hardest to fill first)
  const orRegs = sorted.filter((r) => r.shiftType === "OR");

  function getOrCandidatesForSlot(day: DayOfWeek, shift: ShiftPeriod) {
    return orRegs.filter(
      (r) =>
        r.dayOfWeek === day &&
        r.shifts.includes(shift) &&
        !tracker.get(r.employeeId)?.orUsedDays.has(day) &&
        canWorkDay(r.employeeId, day) &&
        !isAlreadyAssigned(r.employeeId, day, shift)
    );
  }

  // Sort slots: hardest to fill first
  allSlots.sort((a, b) => {
    const aCandidates = getOrCandidatesForSlot(a.day, a.shift).length;
    const bCandidates = getOrCandidatesForSlot(b.day, b.shift).length;
    return aCandidates - bCandidates;
  });

  for (const slot of allSlots) {
    const currentCount = getSlotCount(slot.day, slot.shift);
    const needed = config.employeesPerShift - currentCount;
    if (needed <= 0) continue;

    // Get OR candidates, re-filter (state may have changed)
    const candidates = orRegs
      .filter(
        (r) =>
          r.dayOfWeek === slot.day &&
          r.shifts.includes(slot.shift) &&
          !tracker.get(r.employeeId)?.orUsedDays.has(slot.day) &&
          canWorkDay(r.employeeId, slot.day) &&
          !isAlreadyAssigned(r.employeeId, slot.day, slot.shift)
      )
      .sort((a, b) => {
        // Primary: balance (fewest shifts first)
        const aShifts = tracker.get(a.employeeId)?.assignedShifts || 0;
        const bShifts = tracker.get(b.employeeId)?.assignedShifts || 0;
        if (aShifts !== bShifts) return aShifts - bShifts;
        // Secondary: earlier submission
        return a.submittedAt.getTime() - b.submittedAt.getTime();
      });

    const toAssign = Math.min(needed, candidates.length);
    for (let i = 0; i < toAssign; i++) {
      const c = candidates[i];
      addAssignment(c.employeeId, c.employeeName, slot.day, slot.shift);
      // Mark OR slot used for this day
      const t = tracker.get(c.employeeId);
      if (t) t.orUsedDays.add(slot.day);
    }
  }

  // Also handle single-shift OR registrations (only 1 shift selected with OR type)
  // These are effectively direct assignments
  const singleOrRegs = sorted.filter(
    (r) => r.shiftType === "OR" && r.shifts.length === 1
  );
  for (const reg of singleOrRegs) {
    const shift = reg.shifts[0];
    if (
      getSlotCount(reg.dayOfWeek, shift) < config.employeesPerShift &&
      canWorkDay(reg.employeeId, reg.dayOfWeek) &&
      !isAlreadyAssigned(reg.employeeId, reg.dayOfWeek, shift) &&
      !tracker.get(reg.employeeId)?.orUsedDays.has(reg.dayOfWeek)
    ) {
      addAssignment(reg.employeeId, reg.employeeName, reg.dayOfWeek, shift);
      const t = tracker.get(reg.employeeId);
      if (t) t.orUsedDays.add(reg.dayOfWeek);
    }
  }

  // ═══ STEP 4: CHECK UNDERSTAFFED SLOTS ═══
  for (const day of DAYS_OF_WEEK) {
    for (const shift of SHIFT_PERIODS) {
      const count = getSlotCount(day, shift);
      if (count < config.employeesPerShift) {
        conflicts.push({
          type: "UNDERSTAFFED",
          message: `${DAY_LABELS[day]} ca ${SHIFTS[shift].label}: Chỉ có ${count}/${config.employeesPerShift} NV`,
          dayOfWeek: day,
          shift,
        });
      }
    }
  }

  // ═══ STEP 5: CHECK DAYS OFF ═══
  for (const [empId, t] of tracker) {
    if (t.workedDays.size === 0) continue; // Not assigned at all
    const daysOff = 7 - t.workedDays.size;
    if (daysOff < config.minDaysOff) {
      conflicts.push({
        type: "NO_DAY_OFF",
        message: `${t.name} không có ngày nghỉ (${t.workedDays.size}/7 ngày)`,
        employeeId: empId,
      });
    }
  }

  // ═══ STEP 6: STATS ═══
  const employeeShiftCounts: SchedulingStats["employeeShiftCounts"] = [];
  for (const [empId, t] of tracker) {
    if (t.assignedShifts > 0) {
      employeeShiftCounts.push({
        employeeId: empId,
        name: t.name,
        count: t.assignedShifts,
      });
    }
  }
  employeeShiftCounts.sort((a, b) => b.count - a.count);

  // Fulfillment rate: how many registration wishes were fulfilled
  let totalWishes = 0;
  let fulfilledWishes = 0;
  for (const reg of sorted) {
    if (reg.shiftType === "AND") {
      for (const shift of reg.shifts) {
        totalWishes++;
        if (isAlreadyAssigned(reg.employeeId, reg.dayOfWeek, shift)) {
          fulfilledWishes++;
        }
      }
    } else {
      // OR: fulfilled if ANY of the shifts got assigned
      totalWishes++;
      const fulfilled = reg.shifts.some((shift) =>
        isAlreadyAssigned(reg.employeeId, reg.dayOfWeek, shift)
      );
      if (fulfilled) fulfilledWishes++;
    }
  }

  return {
    assignments,
    conflicts,
    warnings,
    stats: {
      totalAssignments: assignments.filter((a) => !a.isPeakExtra).length,
      employeeShiftCounts,
      fulfillmentRate:
        totalWishes > 0
          ? Math.round((fulfilledWishes / totalWishes) * 100)
          : 0,
    },
  };
}
