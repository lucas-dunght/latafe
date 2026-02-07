import {
  startOfWeek,
  endOfWeek,
  addWeeks,
  format,
  isBefore,
  isAfter,
  setHours,
  setMinutes,
  setSeconds,
  addDays,
} from "date-fns";
import { vi } from "date-fns/locale";

// Days of week enum values matching Prisma
export const DAYS_OF_WEEK = [
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
  "SUN",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export const DAY_LABELS: Record<string, string> = {
  MON: "Thứ 2",
  TUE: "Thứ 3",
  WED: "Thứ 4",
  THU: "Thứ 5",
  FRI: "Thứ 6",
  SAT: "Thứ 7",
  SUN: "CN",
};

export const DAY_INDEX: Record<string, number> = {
  MON: 0,
  TUE: 1,
  WED: 2,
  THU: 3,
  FRI: 4,
  SAT: 5,
  SUN: 6,
};

export type ShiftPeriod = "MORNING" | "AFTERNOON" | "EVENING";

export const SHIFTS: Record<
  ShiftPeriod,
  { label: string; start: string; end: string; hours: number }
> = {
  MORNING: { label: "Sáng", start: "07:00", end: "12:00", hours: 5 },
  AFTERNOON: { label: "Chiều", start: "12:00", end: "17:00", hours: 5 },
  EVENING: { label: "Tối", start: "17:00", end: "22:00", hours: 5 },
};

export const SHIFT_PERIODS: ShiftPeriod[] = [
  "MORNING",
  "AFTERNOON",
  "EVENING",
];

// Get Monday 00:00:00 of the week containing the given date
export function getWeekStart(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1 }); // Monday
}

// Get Sunday 23:59:59 of the week
export function getWeekEnd(date: Date): Date {
  return endOfWeek(date, { weekStartsOn: 1 });
}

// Get Monday of next week
export function getNextWeekStart(date: Date): Date {
  return addWeeks(getWeekStart(date), 1);
}

// Get Monday of current week
export function getCurrentWeekStart(): Date {
  return getWeekStart(new Date());
}

// Format "10/02 - 16/02/2026"
export function formatWeekRange(weekStart: Date): string {
  const weekEnd = getWeekEnd(weekStart);
  const startStr = format(weekStart, "dd/MM", { locale: vi });
  const endStr = format(weekEnd, "dd/MM/yyyy", { locale: vi });
  return `${startStr} - ${endStr}`;
}

// Get date for a specific day in the week
export function getDateForDay(weekStart: Date, day: DayOfWeek): Date {
  return addDays(weekStart, DAY_INDEX[day]);
}

// Format date as "dd/MM"
export function formatShortDate(date: Date): string {
  return format(date, "dd/MM");
}

// Registration deadline: Saturday 18:00 of the PREVIOUS week
// (Registration opens on Friday for NEXT week's schedule)
export function getRegistrationDeadline(weekStart: Date): Date {
  // weekStart is Monday of the target week
  // Deadline is Saturday before that Monday = weekStart - 2 days, at 18:00
  const saturday = addDays(weekStart, -2);
  return setSeconds(setMinutes(setHours(saturday, 18), 0), 0);
}

// Registration remind time: Saturday 12:00 of the previous week
export function getRegistrationRemindTime(weekStart: Date): Date {
  const saturday = addDays(weekStart, -2);
  return setSeconds(setMinutes(setHours(saturday, 12), 0), 0);
}

// Registration opens: Friday of the previous week
export function getRegistrationOpenTime(weekStart: Date): Date {
  const friday = addDays(weekStart, -3);
  return setSeconds(setMinutes(setHours(friday, 0), 0), 0);
}

// Check if registration is currently open for a target week
export function isRegistrationOpen(weekStart: Date): boolean {
  const now = new Date();
  const openTime = getRegistrationOpenTime(weekStart);
  const deadline = getRegistrationDeadline(weekStart);
  return isAfter(now, openTime) && isBefore(now, deadline);
}

// Check if deadline has passed
export function isDeadlinePassed(weekStart: Date): boolean {
  const now = new Date();
  const deadline = getRegistrationDeadline(weekStart);
  return isAfter(now, deadline);
}

// Get the target week for registration (next week from now)
export function getRegistrationTargetWeek(): Date {
  return getNextWeekStart(new Date());
}

// Convert weekStart Date to ISO string (for API queries)
export function weekStartToISO(date: Date): string {
  return date.toISOString();
}

// Parse ISO string back to Date
export function parseWeekStart(iso: string): Date {
  return new Date(iso);
}
