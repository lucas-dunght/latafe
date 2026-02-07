import { format } from "date-fns";

/* eslint-disable @typescript-eslint/no-explicit-any */

function fmtTr(amount: number): string {
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}tr`;
  if (amount >= 1000) return `${Math.round(amount / 1000)}k`;
  return `${amount}d`;
}

function fmtDate(d: Date | string): string {
  const dt = typeof d === "string" ? new Date(d) : d;
  return format(dt, "dd/MM");
}

export function prepEmployees(employees: any[]): string {
  const lines = employees.map((e) => {
    const type =
      e.type === "FULL_TIME" ? "FT" : e.type === "PART_TIME" ? "PT" : "QL";
    const status =
      e.status === "OFFICIAL" ? "CT" : e.status === "PROBATION" ? "TV" : "NV";
    const rate = `${Math.round(e.salaryRate / 1000)}k/h`;
    return `${e.employeeCode}|${e.name}|${type}|${status}|${rate}`;
  });
  return `NHAN VIEN (${employees.length}):\n${lines.join("\n")}`;
}

export function prepAttendanceSummary(
  records: any[],
  monthLabel: string
): string {
  const byEmployee: Record<string, any[]> = {};
  for (const r of records) {
    const empId = r.employeeId;
    if (!byEmployee[empId]) byEmployee[empId] = [];
    byEmployee[empId].push(r);
  }

  const lines: string[] = [];
  for (const [, recs] of Object.entries(byEmployee)) {
    const emp = recs[0]?.employee;
    if (!emp) continue;
    const totalShifts = recs.filter((r: any) => r.status !== "ABSENT").length;
    const totalHours = recs.reduce(
      (s: number, r: any) => s + (r.actualHours ?? 0),
      0
    );
    const lateRecs = recs.filter((r: any) => r.isLate);
    const earlyBirds = recs.filter((r: any) => r.isEarlyBird).length;

    const lateDetail =
      lateRecs.length > 0
        ? `muon ${lateRecs.length} (${lateRecs.map((r: any) => `${fmtDate(r.date)} ${r.lateMinutes}p`).join(", ")})`
        : "muon 0";

    lines.push(
      `${emp.employeeCode}|${emp.name}: ${totalShifts} buoi, ${totalHours.toFixed(1)}h, ${lateDetail}, som ${earlyBirds}`
    );
  }

  return `CHAM CONG ${monthLabel} (${records.length} records):\n${lines.join("\n")}`;
}

export function prepRegistrations(
  registrations: any[],
  employees: any[]
): string {
  const byEmployee: Record<string, any[]> = {};
  for (const r of registrations) {
    const empId = r.employeeId;
    if (!byEmployee[empId]) byEmployee[empId] = [];
    byEmployee[empId].push(r);
  }

  const lines: string[] = [];
  for (const [empId, regs] of Object.entries(byEmployee)) {
    const emp =
      regs[0]?.employee || employees.find((e: any) => e.id === empId);
    if (!emp) continue;
    const dayMap: Record<string, string[]> = {};
    for (const reg of regs) {
      if (!dayMap[reg.dayOfWeek]) dayMap[reg.dayOfWeek] = [];
      for (const s of reg.shifts) {
        const label =
          s === "MORNING" ? "S" : s === "AFTERNOON" ? "C" : "T";
        dayMap[reg.dayOfWeek].push(label);
      }
    }
    const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]
      .map((d) => `${d}[${dayMap[d]?.join(",") || "nghi"}]`)
      .join(" ");
    const type = regs[0]?.shiftType || "OR";
    lines.push(`${emp.employeeCode}|${emp.name}: ${days} | ${type}`);
  }

  return `DANG KY (${Object.keys(byEmployee).length} NV):\n${lines.join("\n")}`;
}

export function prepPayrollSummary(payrolls: any[]): string {
  const lines = payrolls.map((p: any) => {
    const emp = p.employee;
    const parts: string[] = [
      `${p.totalHours}h`,
      `CB ${fmtTr(p.normalPay)}`,
    ];
    if (p.holidayPay > 0) parts.push(`Le +${fmtTr(p.holidayPay)}`);
    if (p.mealAllowance > 0) parts.push(`An +${fmtTr(p.mealAllowance)}`);
    if (p.totalPenalty > 0) parts.push(`Phat -${fmtTr(p.totalPenalty)}`);
    if (p.totalBonus > 0) parts.push(`Thuong +${fmtTr(p.totalBonus)}`);
    if (p.advancePaid > 0) parts.push(`TU -${fmtTr(p.advancePaid)}`);
    parts.push(`→ Linh ${fmtTr(p.netPay)}`);
    const type =
      emp?.type === "FULL_TIME"
        ? "FT"
        : emp?.type === "PART_TIME"
          ? "PT"
          : "QL";
    return `${emp?.employeeCode}|${emp?.name}|${type}: ${parts.join(", ")}`;
  });
  return `BANG LUONG (${payrolls.length} NV):\n${lines.join("\n")}`;
}

export function prepPenaltySummary(penalties: any[]): string {
  const lines = penalties.map(
    (p: any) =>
      `${p.employee?.employeeCode}|${p.employee?.name}: muon ${p.lateMinutes}p, lan ${p.lateCount}, phat ${fmtTr(p.penaltyAmount)}`
  );
  return `PHAT (${penalties.length}):\n${lines.join("\n")}`;
}
