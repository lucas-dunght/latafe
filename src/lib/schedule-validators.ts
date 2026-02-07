import { DAYS_OF_WEEK, SHIFT_PERIODS, DAY_LABELS, SHIFTS } from "./week-utils";
import type { ShiftPeriod, DayOfWeek } from "./week-utils";

interface AssignmentInput {
  employeeId: string;
  employeeName?: string;
  dayOfWeek: string;
  shift: string;
  isPeakExtra: boolean;
}

interface EmployeeInput {
  id: string;
  name: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateSchedule(
  assignments: AssignmentInput[],
  employees: EmployeeInput[],
  employeesPerShift = 2
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Rule 1: Each shift should have exactly employeesPerShift regular NVs
  for (const day of DAYS_OF_WEEK) {
    for (const shift of SHIFT_PERIODS) {
      const regularCount = assignments.filter(
        (a) =>
          a.dayOfWeek === day && a.shift === shift && !a.isPeakExtra
      ).length;
      if (regularCount < employeesPerShift) {
        errors.push(
          `${DAY_LABELS[day]} ca ${SHIFTS[shift as ShiftPeriod].label}: Chỉ có ${regularCount}/${employeesPerShift} NV`
        );
      }
      if (regularCount > employeesPerShift) {
        warnings.push(
          `${DAY_LABELS[day]} ca ${SHIFTS[shift as ShiftPeriod].label}: Có ${regularCount} NV (thừa ${regularCount - employeesPerShift})`
        );
      }
    }
  }

  // Rule 2: Each employee must have >= 1 day off
  const employeeIds = new Set(assignments.map((a) => a.employeeId));
  for (const empId of employeeIds) {
    const empAssignments = assignments.filter(
      (a) => a.employeeId === empId && !a.isPeakExtra
    );
    const workedDays = new Set(empAssignments.map((a) => a.dayOfWeek));
    const emp = employees.find((e) => e.id === empId);
    const name = emp?.name || empId;

    if (workedDays.size === 7) {
      errors.push(`${name} không có ngày nghỉ (7/7 ngày)`);
    }
    if (workedDays.size === 6) {
      warnings.push(`${name} chỉ nghỉ 1 ngày (6/7 ngày)`);
    }
  }

  // Rule 3: Balance check
  const shiftCounts: Record<string, number> = {};
  for (const empId of employeeIds) {
    shiftCounts[empId] = assignments.filter(
      (a) => a.employeeId === empId && !a.isPeakExtra
    ).length;
  }
  const counts = Object.values(shiftCounts);
  if (counts.length > 1) {
    const max = Math.max(...counts);
    const min = Math.min(...counts);
    if (max - min > 4) {
      const maxEmp = employees.find(
        (e) => shiftCounts[e.id] === max
      );
      const minEmp = employees.find(
        (e) => shiftCounts[e.id] === min
      );
      warnings.push(
        `Chênh lệch ca lớn: ${maxEmp?.name || "?"} (${max} ca) vs ${minEmp?.name || "?"} (${min} ca)`
      );
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

// Validate registration entries before saving
export function validateRegistration(
  entries: { dayOfWeek: string; shifts: string[]; shiftType?: string }[]
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  const daysWithShifts = entries.filter((e) => e.shifts.length > 0);
  const daysOff = entries.filter((e) => e.shifts.length === 0);

  if (daysWithShifts.length === 0) {
    errors.push("Phải đăng ký ít nhất 1 ngày có ca");
  }

  if (daysOff.length === 0) {
    errors.push("Phải có ít nhất 1 ngày nghỉ");
  }

  for (const entry of daysWithShifts) {
    if (entry.shifts.length >= 2 && !entry.shiftType) {
      errors.push(
        `${DAY_LABELS[entry.dayOfWeek]}: Chọn ${entry.shifts.length} ca nhưng chưa chọn HOẶC/VÀ`
      );
    }
  }

  return { isValid: errors.length === 0, errors };
}
