import { formatCurrency } from "./constants";

export interface PenaltyConfig {
  graceCount: number; // 1 — free passes per month
  graceMinutes: number; // 5
  penaltyLevel2: number; // 50000
  penaltyLevel3Plus: number; // 100000
}

export const DEFAULT_PENALTY_CONFIG: PenaltyConfig = {
  graceCount: 1,
  graceMinutes: 5,
  penaltyLevel2: 50000,
  penaltyLevel3Plus: 100000,
};

export interface AttendanceInput {
  id: string;
  employeeId: string;
  date: Date;
  isLate: boolean;
  lateMinutes: number;
  isEarlyBird: boolean;
  clockIn: string;
  clockOut: string;
  assignedShift: string;
}

export interface PenaltyRecord {
  employeeId: string;
  attendanceId: string;
  month: Date;
  lateCount: number;
  lateMinutes: number;
  penaltyAmount: number;
  notificationType: "REMINDER" | "WARNING" | "PENALTY";
}

export interface FundResult {
  month: Date;
  totalAmount: number;
  topContributorId: string | null;
  topContributorTotal: number;
}

export interface ExemplaryPointRecord {
  employeeId: string;
  date: Date;
  points: number;
  reason: string;
}

export interface LeaderboardEntry {
  employeeId: string;
  totalPoints: number;
  totalMorningShifts: number;
  avgClockIn: string;
  avgClockOut: string;
}

export interface NotificationDraft {
  employeeId: string;
  type: string;
  title: string;
  message: string;
  channel: "BOTH";
}

export interface PenaltyOutput {
  penalties: PenaltyRecord[];
  fund: FundResult;
  exemplaryPoints: ExemplaryPointRecord[];
  leaderboard: LeaderboardEntry[];
  notifications: NotificationDraft[];
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

/**
 * Calculate penalties, fund, exemplary points, and leaderboard for a month
 */
export function calculatePenalties(
  attendanceRecords: AttendanceInput[],
  month: Date,
  config: PenaltyConfig = DEFAULT_PENALTY_CONFIG
): PenaltyOutput {
  const penalties: PenaltyRecord[] = [];
  const notifications: NotificationDraft[] = [];

  // STEP 1: Group late records by employee, sorted by date
  const lateByEmployee = new Map<string, AttendanceInput[]>();
  for (const record of attendanceRecords) {
    if (!record.isLate) continue;
    if (!lateByEmployee.has(record.employeeId)) {
      lateByEmployee.set(record.employeeId, []);
    }
    lateByEmployee.get(record.employeeId)!.push(record);
  }

  // Sort each group by date
  for (const [, records] of lateByEmployee) {
    records.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  // STEP 2: Calculate penalties per employee
  for (const [employeeId, lateRecords] of lateByEmployee) {
    let lateCount = 0;

    for (const record of lateRecords) {
      lateCount++;

      let penaltyAmount = 0;
      let notificationType: "REMINDER" | "WARNING" | "PENALTY";
      let message: string;

      if (lateCount <= config.graceCount) {
        // Within grace count — reminder only, no penalty
        penaltyAmount = 0;
        notificationType = "REMINDER";
        message = `Bạn đi muộn lần ${lateCount}: ${record.lateMinutes} phút. Lần này được miễn phạt.`;
      } else if (lateCount === config.graceCount + 1) {
        // First penalized offense
        penaltyAmount = config.penaltyLevel2;
        notificationType = "PENALTY";
        message =
          `Bạn đi muộn lần ${lateCount}: ${record.lateMinutes} phút. ` +
          `Phạt ${formatCurrency(penaltyAmount)}đ. ` +
          `Đề nghị bạn tuân thủ đi làm đúng giờ.`;
      } else {
        // Subsequent offenses
        penaltyAmount = config.penaltyLevel3Plus;
        notificationType = "PENALTY";
        message =
          `Bạn đi muộn lần ${lateCount}: ${record.lateMinutes} phút. ` +
          `Phạt ${formatCurrency(penaltyAmount)}đ. ` +
          `Đề nghị bạn tuân thủ đi làm đúng giờ.`;
      }

      penalties.push({
        employeeId,
        attendanceId: record.id,
        month,
        lateCount,
        lateMinutes: record.lateMinutes,
        penaltyAmount,
        notificationType,
      });

      notifications.push({
        employeeId,
        type: `LATE_${notificationType}`,
        title: `Đi muộn lần ${lateCount}`,
        message,
        channel: "BOTH",
      });
    }
  }

  // STEP 3: Calculate penalty fund
  const totalFund = penalties.reduce((sum, p) => sum + p.penaltyAmount, 0);

  // Group penalty amounts by employee
  const amountByEmployee = new Map<string, number>();
  for (const p of penalties) {
    amountByEmployee.set(
      p.employeeId,
      (amountByEmployee.get(p.employeeId) || 0) + p.penaltyAmount
    );
  }

  let topContributorId: string | null = null;
  let topContributorTotal = 0;
  for (const [empId, total] of amountByEmployee) {
    if (total > topContributorTotal) {
      topContributorTotal = total;
      topContributorId = empId;
    }
  }

  const fund: FundResult = {
    month,
    totalAmount: totalFund,
    topContributorId,
    topContributorTotal,
  };

  // Notification for top contributor
  if (topContributorId && topContributorTotal > 0) {
    notifications.push({
      employeeId: topContributorId,
      type: "FUND_TOP_CONTRIBUTOR",
      title: "Vinh danh quỹ phạt tháng",
      message: `Cảm ơn bạn đã đóng góp ${formatCurrency(topContributorTotal)}đ cho quỹ béo! Mong tháng sau không như vậy!`,
      channel: "BOTH",
    });
  }

  // STEP 4: Calculate exemplary points
  const exemplaryPoints: ExemplaryPointRecord[] = [];
  for (const record of attendanceRecords) {
    if (record.isEarlyBird) {
      exemplaryPoints.push({
        employeeId: record.employeeId,
        date: record.date,
        points: 1,
        reason: "Early arrival before 06:55",
      });
    }
  }

  // STEP 5: Build leaderboard
  const pointsByEmployee = new Map<string, ExemplaryPointRecord[]>();
  for (const point of exemplaryPoints) {
    if (!pointsByEmployee.has(point.employeeId)) {
      pointsByEmployee.set(point.employeeId, []);
    }
    pointsByEmployee.get(point.employeeId)!.push(point);
  }

  // Calculate avg clockIn/clockOut per employee
  const morningRecordsByEmployee = new Map<string, AttendanceInput[]>();
  for (const record of attendanceRecords) {
    if (record.assignedShift !== "MORNING") continue;
    if (!morningRecordsByEmployee.has(record.employeeId)) {
      morningRecordsByEmployee.set(record.employeeId, []);
    }
    morningRecordsByEmployee.get(record.employeeId)!.push(record);
  }

  const leaderboard: LeaderboardEntry[] = [];
  for (const [empId, points] of pointsByEmployee) {
    const morningRecords = morningRecordsByEmployee.get(empId) || [];
    const totalMorningShifts = morningRecords.length;
    if (totalMorningShifts === 0) continue;

    const avgInMinutes =
      morningRecords.reduce((sum, r) => sum + timeToMinutes(r.clockIn), 0) /
      morningRecords.length;
    const avgOutMinutes =
      morningRecords.reduce((sum, r) => sum + timeToMinutes(r.clockOut), 0) /
      morningRecords.length;

    leaderboard.push({
      employeeId: empId,
      totalPoints: points.length,
      totalMorningShifts,
      avgClockIn: minutesToTime(Math.round(avgInMinutes)),
      avgClockOut: minutesToTime(Math.round(avgOutMinutes)),
    });
  }

  // Sort: more points > earlier avg clockIn > later avg clockOut
  leaderboard.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (a.avgClockIn !== b.avgClockIn)
      return a.avgClockIn.localeCompare(b.avgClockIn);
    return b.avgClockOut.localeCompare(a.avgClockOut);
  });

  // Notifications for top 2 exemplary employees
  for (let i = 0; i < Math.min(2, leaderboard.length); i++) {
    const entry = leaderboard[i];
    if (entry.totalPoints === 0) continue;
    notifications.push({
      employeeId: entry.employeeId,
      type: "EXEMPLARY_AWARD",
      title:
        i === 0 ? "NV gương mẫu #1 tháng này" : "NV gương mẫu #2 tháng này",
      message: `Chúc mừng! Bạn đạt top ${i + 1} nhân viên gương mẫu tháng này với ${entry.totalPoints} điểm. Thưởng 1 ly đồ uống miễn phí!`,
      channel: "BOTH",
    });
  }

  return { penalties, fund, exemplaryPoints, leaderboard, notifications };
}
