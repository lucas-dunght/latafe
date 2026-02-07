import type { ParsedAttendance } from "./attendance-parser";

// Shift time definitions
const SHIFT_TIMES: Record<string, { start: string; end: string }> = {
  MORNING: { start: "07:00", end: "12:00" },
  AFTERNOON: { start: "12:00", end: "17:00" },
  EVENING: { start: "17:00", end: "22:00" },
};

export interface ReconcileInput {
  records: ParsedAttendance[];
  assignments: {
    id: string;
    employeeId: string;
    dayOfWeek: string;
    shift: string;
    employee: { employeeCode: string };
  }[];
  employees: { id: string; employeeCode: string; name: string }[];
  earlyBirdTime?: string; // default "06:55"
  graceMinutes?: number; // default 5
}

export interface ReconciledRecord {
  employeeId: string;
  date: Date;
  clockIn: string;
  clockOut: string;
  assignedShift: string;
  shiftStart: string;
  shiftEnd: string;
  actualHours: number;
  isLate: boolean;
  lateMinutes: number;
  isEarlyBird: boolean;
  status: "NORMAL" | "LATE" | "ABSENT";
}

export interface Discrepancy {
  type:
    | "NO_SCHEDULE"
    | "NO_ATTENDANCE"
    | "EMPLOYEE_NOT_FOUND"
    | "MISSING_CLOCK_OUT"
    | "MULTIPLE_RECORDS";
  message: string;
  employeeCode?: string;
  date?: Date;
  shift?: string;
}

export interface ReconcileOutput {
  attendanceRecords: ReconciledRecord[];
  discrepancies: Discrepancy[];
  summary: {
    total: number;
    onTime: number;
    late: number;
    absent: number;
  };
}

/**
 * Round time UP to nearest 30-minute mark
 * "07:06" → "07:30", "07:35" → "08:00", "07:30" → "07:30"
 */
export function roundUpTo30Min(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (m === 0 || m === 30) return time;
  if (m < 30) {
    return `${h.toString().padStart(2, "0")}:30`;
  }
  // m > 30 → next hour
  const newH = h + 1;
  return `${newH.toString().padStart(2, "0")}:00`;
}

/**
 * Convert "HH:mm" to total minutes since midnight
 */
function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Calculate actual hours worked
 */
export function calculateActualHours(
  clockIn: string,
  clockOut: string,
  shiftStart: string,
  shiftEnd: string,
  graceMinutes: number = 5
): {
  actualHours: number;
  isLate: boolean;
  lateMinutes: number;
  effectiveStart: string;
} {
  const ciMin = timeToMinutes(clockIn);
  const ssMin = timeToMinutes(shiftStart);
  const seMin = timeToMinutes(shiftEnd);
  const coMin = timeToMinutes(clockOut);

  // Cap clock-out to shift end (don't count overtime)
  const effectiveEndMin = Math.min(coMin, seMin);

  if (ciMin <= ssMin) {
    // On time or early
    return {
      actualHours: (seMin - ssMin) / 60,
      isLate: false,
      lateMinutes: 0,
      effectiveStart: shiftStart,
    };
  }

  const lateMinutes = ciMin - ssMin;

  if (lateMinutes <= graceMinutes) {
    // Within grace period — still count full shift but mark late
    return {
      actualHours: (seMin - ssMin) / 60,
      isLate: true,
      lateMinutes,
      effectiveStart: shiftStart,
    };
  }

  // Late beyond grace — round up clockIn to 30min mark
  const roundedStart = roundUpTo30Min(clockIn);
  const rsMin = timeToMinutes(roundedStart);
  const actualHours = Math.max(0, (effectiveEndMin - rsMin) / 60);

  return {
    actualHours,
    isLate: true,
    lateMinutes,
    effectiveStart: roundedStart,
  };
}

/**
 * Infer shift from clockIn time
 */
function inferShift(clockIn: string): string {
  const min = timeToMinutes(clockIn);
  if (min < timeToMinutes("12:00")) return "MORNING";
  if (min < timeToMinutes("17:00")) return "AFTERNOON";
  return "EVENING";
}

/**
 * Get DayOfWeek enum from Date
 */
function getDayOfWeek(date: Date): string {
  const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  return days[date.getDay()];
}

/**
 * Reconcile parsed attendance records against schedule assignments
 */
export function reconcile(input: ReconcileInput): ReconcileOutput {
  const {
    records,
    assignments,
    employees,
    earlyBirdTime = "06:55",
    graceMinutes = 5,
  } = input;

  const attendanceRecords: ReconciledRecord[] = [];
  const discrepancies: Discrepancy[] = [];

  // Build employee lookup by code
  const empByCode = new Map(employees.map((e) => [e.employeeCode, e]));

  // Build assignment lookup: "employeeId_date_shift" → assignment
  const assignmentMap = new Map<
    string,
    (typeof assignments)[0]
  >();
  // Also track all assignments by "employeeId_date"
  const assignmentsByEmpDate = new Map<string, (typeof assignments)[0][]>();

  for (const a of assignments) {
    const emp = employees.find((e) => e.id === a.employeeId);
    if (!emp) continue;
    // We need to get the date from weekStart + dayOfWeek offset — but assignments don't have a date directly
    // They have dayOfWeek. We'll match by dayOfWeek instead.
    const key = `${a.employeeId}_${a.dayOfWeek}_${a.shift}`;
    assignmentMap.set(key, a);

    const dayKey = `${a.employeeId}_${a.dayOfWeek}`;
    if (!assignmentsByEmpDate.has(dayKey)) {
      assignmentsByEmpDate.set(dayKey, []);
    }
    assignmentsByEmpDate.get(dayKey)!.push(a);
  }

  // Track matched assignments to detect absences
  const matchedAssignmentKeys = new Set<string>();

  // STEP 1: Process each attendance record
  for (const record of records) {
    const emp = empByCode.get(record.employeeCode);
    if (!emp) {
      discrepancies.push({
        type: "EMPLOYEE_NOT_FOUND",
        message: `Mã NV "${record.employeeCode}" (${record.employeeName}) không tìm thấy trong hệ thống`,
        employeeCode: record.employeeCode,
      });
      continue;
    }

    if (!record.clockIn) continue;

    if (!record.clockOut) {
      discrepancies.push({
        type: "MISSING_CLOCK_OUT",
        message: `${record.employeeCode} ngày ${formatDate(record.date)}: Thiếu giờ ra`,
        employeeCode: record.employeeCode,
        date: record.date,
      });
      // Create record with clockOut = shiftEnd (best guess)
    }

    const dayOfWeek = getDayOfWeek(record.date);

    // Find matching assignment
    const inferredShift = inferShift(record.clockIn);
    const assignKey = `${emp.id}_${dayOfWeek}_${inferredShift}`;
    const assignment = assignmentMap.get(assignKey);

    let shift: string;
    let shiftStart: string;
    let shiftEnd: string;

    if (assignment) {
      shift = assignment.shift;
      shiftStart = SHIFT_TIMES[shift].start;
      shiftEnd = SHIFT_TIMES[shift].end;
      matchedAssignmentKeys.add(assignKey);
    } else {
      // No matching schedule — infer from clockIn
      shift = inferredShift;
      shiftStart = SHIFT_TIMES[shift].start;
      shiftEnd = SHIFT_TIMES[shift].end;
      discrepancies.push({
        type: "NO_SCHEDULE",
        message: `${record.employeeCode} ngày ${formatDate(record.date)}: Có chấm công ca ${shiftLabel(shift)} nhưng không có lịch phân ca`,
        employeeCode: record.employeeCode,
        date: record.date,
        shift,
      });
    }

    const clockOut = record.clockOut || shiftEnd;

    const calc = calculateActualHours(
      record.clockIn,
      clockOut,
      shiftStart,
      shiftEnd,
      graceMinutes
    );

    // Check early bird (only MORNING shift, arrived before earlyBirdTime)
    const isEarlyBird =
      shift === "MORNING" &&
      timeToMinutes(record.clockIn) <= timeToMinutes(earlyBirdTime);

    const status = calc.isLate ? "LATE" : "NORMAL";

    attendanceRecords.push({
      employeeId: emp.id,
      date: record.date,
      clockIn: record.clockIn,
      clockOut,
      assignedShift: shift,
      shiftStart,
      shiftEnd,
      actualHours: calc.actualHours,
      isLate: calc.isLate,
      lateMinutes: calc.lateMinutes,
      isEarlyBird,
      status,
    });
  }

  // STEP 2: Detect absences — assignments with no matching attendance
  for (const a of assignments) {
    const key = `${a.employeeId}_${a.dayOfWeek}_${a.shift}`;
    if (!matchedAssignmentKeys.has(key)) {
      const emp = employees.find((e) => e.id === a.employeeId);
      discrepancies.push({
        type: "NO_ATTENDANCE",
        message: `${emp?.employeeCode || "?"} ${dayLabel(a.dayOfWeek)} ca ${shiftLabel(a.shift)}: Có lịch nhưng không có chấm công (vắng mặt)`,
        employeeCode: emp?.employeeCode,
        shift: a.shift,
      });
    }
  }

  const summary = {
    total: attendanceRecords.length,
    onTime: attendanceRecords.filter((r) => r.status === "NORMAL").length,
    late: attendanceRecords.filter((r) => r.status === "LATE").length,
    absent: 0, // Absences are in discrepancies
  };

  return { attendanceRecords, discrepancies, summary };
}

function formatDate(d: Date): string {
  return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
}

function shiftLabel(s: string): string {
  return s === "MORNING" ? "Sáng" : s === "AFTERNOON" ? "Chiều" : "Tối";
}

function dayLabel(d: string): string {
  const map: Record<string, string> = {
    MON: "T2",
    TUE: "T3",
    WED: "T4",
    THU: "T5",
    FRI: "T6",
    SAT: "T7",
    SUN: "CN",
  };
  return map[d] || d;
}
