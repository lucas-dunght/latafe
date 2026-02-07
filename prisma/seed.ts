import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import bcrypt from "bcryptjs";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// ============================================================
// HELPERS
// ============================================================

function d(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day);
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number): Date {
  const r = new Date(date);
  r.setDate(r.getDate() + days);
  return r;
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomTime(baseHour: number, baseMin: number, jitterMin: number): string {
  const jitter = randomBetween(-jitterMin, jitterMin * 2);
  let totalMin = baseHour * 60 + baseMin + jitter;
  if (totalMin < 0) totalMin = 0;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// ============================================================
// MAIN SEED
// ============================================================

async function main() {
  console.log("🌱 Seeding comprehensive demo data...\n");

  // Clean existing data in correct order
  await prisma.notification.deleteMany();
  await prisma.payrollAdjustment.deleteMany();
  await prisma.payroll.deleteMany();
  await prisma.exemplaryPoint.deleteMany();
  await prisma.penalty.deleteMany();
  await prisma.penaltyFund.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.scheduleAssignment.deleteMany();
  await prisma.weeklySchedule.deleteMany();
  await prisma.scheduleRegistration.deleteMany();
  await prisma.holiday.deleteMany();
  await prisma.user.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.systemConfig.deleteMany();
  console.log("  Cleaned existing data");

  const hashedBossPassword = await bcrypt.hash("boss123456", 10);
  const hashedEmployeePassword = await bcrypt.hash("nhanvien123", 10);

  // ============================================================
  // 1. BOSS USER
  // ============================================================
  await prisma.user.create({
    data: {
      email: "boss@latafe.com",
      password: hashedBossPassword,
      name: "Boss Quán",
      role: "BOSS",
    },
  });
  console.log("  ✓ Boss account: boss@latafe.com / boss123456");

  // ============================================================
  // 2. EMPLOYEES (10 realistic coffee shop staff)
  // ============================================================
  const employeeData = [
    { code: "NV01", name: "Nguyễn Văn An",     phone: "0901000001", type: "FULL_TIME"  as const, status: "OFFICIAL"  as const, rate: 30000, ratio: 1.0, meal: true,  join: d(2025, 3, 15) },
    { code: "NV02", name: "Trần Thị Bình",     phone: "0901000002", type: "PART_TIME"  as const, status: "PROBATION" as const, rate: 25000, ratio: 0.9, meal: false, join: d(2025, 12, 1) },
    { code: "NV03", name: "Lê Hoàng Châu",     phone: "0901000003", type: "PART_TIME"  as const, status: "OFFICIAL"  as const, rate: 28000, ratio: 1.0, meal: false, join: d(2025, 6, 10) },
    { code: "NV04", name: "Phạm Minh Dũng",    phone: "0901000004", type: "FULL_TIME"  as const, status: "OFFICIAL"  as const, rate: 32000, ratio: 1.0, meal: true,  join: d(2025, 1, 15) },
    { code: "NV05", name: "Hoàng Thị Em",       phone: "0901000005", type: "PART_TIME"  as const, status: "OFFICIAL"  as const, rate: 27000, ratio: 1.0, meal: false, join: d(2025, 8, 1) },
    { code: "NV06", name: "Ngô Văn Phong",      phone: "0901000006", type: "PART_TIME"  as const, status: "PROBATION" as const, rate: 25000, ratio: 0.9, meal: false, join: d(2025, 11, 15) },
    { code: "NV07", name: "Đỗ Thị Giang",       phone: "0901000007", type: "FULL_TIME"  as const, status: "OFFICIAL"  as const, rate: 30000, ratio: 1.0, meal: true,  join: d(2025, 4, 1) },
    { code: "NV08", name: "Vũ Minh Hải",        phone: "0901000008", type: "PART_TIME"  as const, status: "OFFICIAL"  as const, rate: 28000, ratio: 1.0, meal: false, join: d(2025, 7, 20) },
    { code: "NV09", name: "Bùi Thị Hoa",        phone: "0901000009", type: "MANAGER"   as const, status: "OFFICIAL"  as const, rate: 35000, ratio: 1.0, meal: true,  join: d(2025, 1, 1) },
    { code: "NV10", name: "Lý Văn Khanh",       phone: "0901000010", type: "PART_TIME"  as const, status: "PROBATION" as const, rate: 25000, ratio: 0.9, meal: false, join: d(2026, 1, 10) },
  ];

  const empMap: Record<string, string> = {}; // code -> id

  for (const emp of employeeData) {
    const employee = await prisma.employee.create({
      data: {
        employeeCode: emp.code,
        name: emp.name,
        phone: emp.phone,
        email: `${emp.code.toLowerCase()}@latafe.com`,
        type: emp.type,
        status: emp.status,
        salaryRate: emp.rate,
        salaryRatio: emp.ratio,
        mealAllowance: emp.meal,
        joinDate: emp.join,
        isActive: true,
      },
    });
    empMap[emp.code] = employee.id;

    await prisma.user.create({
      data: {
        email: `${emp.code.toLowerCase()}@latafe.com`,
        password: hashedEmployeePassword,
        name: emp.name,
        role: emp.type === "MANAGER" ? "BOSS" : "EMPLOYEE",
        employeeId: employee.id,
      },
    });
  }
  console.log("  ✓ 10 employees created");

  // ============================================================
  // 3. SYSTEM CONFIG
  // ============================================================
  const configs = [
    { key: "shifts.morning.start", value: '"07:00"' },
    { key: "shifts.morning.end", value: '"12:00"' },
    { key: "shifts.afternoon.start", value: '"12:00"' },
    { key: "shifts.afternoon.end", value: '"17:00"' },
    { key: "shifts.evening.start", value: '"17:00"' },
    { key: "shifts.evening.end", value: '"22:00"' },
    { key: "penalty.grace_count", value: "1" },
    { key: "penalty.grace_minutes", value: "5" },
    { key: "penalty.level2_amount", value: "50000" },
    { key: "penalty.level3_amount", value: "100000" },
    { key: "meal.allowance_amount", value: "25000" },
    { key: "meal.min_hours", value: "8" },
    { key: "exemplary.early_time", value: '"06:55"' },
    { key: "registration.open_day", value: '"FRI"' },
    { key: "registration.deadline_day", value: '"SAT"' },
    { key: "registration.deadline_time", value: '"18:00"' },
    { key: "registration.remind_time", value: '"12:00"' },
  ];
  for (const c of configs) {
    await prisma.systemConfig.create({ data: { key: c.key, value: c.value } });
  }
  console.log("  ✓ System configs");

  // ============================================================
  // 4. HOLIDAYS
  // ============================================================
  const holidays = [
    { date: d(2026, 1, 1),  name: "Tết Dương lịch",    mult: 2.0 },
    { date: d(2026, 1, 27), name: "Tết Nguyên Đán 27",  mult: 3.0 },
    { date: d(2026, 1, 28), name: "Tết Nguyên Đán 28",  mult: 3.0 },
    { date: d(2026, 1, 29), name: "Tết Nguyên Đán 29",  mult: 3.0 },
    { date: d(2026, 1, 30), name: "Tết Nguyên Đán 30",  mult: 3.0 },
    { date: d(2026, 4, 30), name: "Giải phóng miền Nam", mult: 2.0 },
    { date: d(2026, 5, 1),  name: "Quốc tế Lao động",   mult: 2.0 },
    { date: d(2026, 9, 2),  name: "Quốc khánh",         mult: 2.0 },
  ];
  for (const h of holidays) {
    await prisma.holiday.create({
      data: { date: h.date, name: h.name, multiplier: h.mult, createdBy: "Boss Quán" },
    });
  }
  console.log("  ✓ Holidays");

  // ============================================================
  // 5. WEEKLY SCHEDULES + ASSIGNMENTS
  // ============================================================

  // Today = 2026-02-07 (Sat)
  // This week: Mon 2026-02-02
  // Last week: Mon 2026-01-26
  // Next week: Mon 2026-02-09

  const thisWeekStart = d(2026, 2, 2);
  const lastWeekStart = d(2026, 1, 26);
  const nextWeekStart = d(2026, 2, 9);

  const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
  const SHIFTS = ["MORNING", "AFTERNOON", "EVENING"] as const;

  // Last week: APPROVED
  const lastWeekSchedule = await prisma.weeklySchedule.create({
    data: { weekStart: lastWeekStart, status: "APPROVED", approvedBy: "Boss Quán", approvedAt: d(2026, 1, 25) },
  });

  // This week: APPROVED
  const thisWeekSchedule = await prisma.weeklySchedule.create({
    data: { weekStart: thisWeekStart, status: "APPROVED", approvedBy: "Boss Quán", approvedAt: d(2026, 2, 1) },
  });

  // Next week: DRAFT
  const nextWeekSchedule = await prisma.weeklySchedule.create({
    data: { weekStart: nextWeekStart, status: "DRAFT" },
  });

  // Assign employees to shifts — realistic coverage
  // Full-timers: NV01, NV04, NV07, NV09 work most days (morning + afternoon or full day)
  // Part-timers: NV02, NV03, NV05, NV06, NV08, NV10 work specific shifts
  const assignmentPlan: { empCode: string; day: typeof DAYS[number]; shift: typeof SHIFTS[number]; peak?: boolean }[] = [];

  for (const day of DAYS) {
    // NV09 (Manager) - works morning every day except SUN
    if (day !== "SUN") assignmentPlan.push({ empCode: "NV09", day, shift: "MORNING" });

    // NV01 (FT) - works morning MON-SAT
    if (day !== "SUN") assignmentPlan.push({ empCode: "NV01", day, shift: "MORNING" });

    // NV04 (FT) - works afternoon MON-FRI, morning SAT
    if (day !== "SUN" && day !== "SAT") assignmentPlan.push({ empCode: "NV04", day, shift: "AFTERNOON" });
    if (day === "SAT") assignmentPlan.push({ empCode: "NV04", day, shift: "MORNING" });

    // NV07 (FT) - works evening MON-SAT
    if (day !== "SUN") assignmentPlan.push({ empCode: "NV07", day, shift: "EVENING" });

    // NV02 (PT) - works afternoon TUE, THU, SAT
    if (["TUE", "THU", "SAT"].includes(day)) assignmentPlan.push({ empCode: "NV02", day, shift: "AFTERNOON" });

    // NV03 (PT) - works afternoon MON, WED, FRI
    if (["MON", "WED", "FRI"].includes(day)) assignmentPlan.push({ empCode: "NV03", day, shift: "AFTERNOON" });

    // NV05 (PT) - works evening MON, WED, FRI, SAT
    if (["MON", "WED", "FRI", "SAT"].includes(day)) assignmentPlan.push({ empCode: "NV05", day, shift: "EVENING" });

    // NV06 (PT) - works morning TUE, THU, SAT
    if (["TUE", "THU", "SAT"].includes(day)) assignmentPlan.push({ empCode: "NV06", day, shift: "MORNING" });

    // NV08 (PT) - works evening TUE, THU, SAT, SUN
    if (["TUE", "THU", "SAT", "SUN"].includes(day)) assignmentPlan.push({ empCode: "NV08", day, shift: "EVENING" });

    // NV10 (PT) - works afternoon SAT, SUN (weekend only)
    if (["SAT", "SUN"].includes(day)) assignmentPlan.push({ empCode: "NV10", day, shift: "AFTERNOON" });
  }

  // Create assignments for all 3 weeks
  for (const schedule of [lastWeekSchedule, thisWeekSchedule, nextWeekSchedule]) {
    for (const a of assignmentPlan) {
      await prisma.scheduleAssignment.create({
        data: {
          scheduleId: schedule.id,
          employeeId: empMap[a.empCode],
          dayOfWeek: a.day,
          shift: a.shift,
          isPeakExtra: a.peak || false,
          status: "ASSIGNED",
        },
      });
    }
  }
  console.log("  ✓ 3 weekly schedules + assignments");

  // ============================================================
  // 6. SCHEDULE REGISTRATIONS (next week)
  // ============================================================
  const registeredCodes = ["NV01", "NV02", "NV03", "NV04", "NV05", "NV07", "NV08", "NV09"];
  for (const code of registeredCodes) {
    // Register for 3-4 days each
    const regDays = DAYS.slice(0, randomBetween(3, 6));
    for (const day of regDays) {
      const shiftOptions = SHIFTS.slice(0, randomBetween(1, 3));
      await prisma.scheduleRegistration.create({
        data: {
          employeeId: empMap[code],
          weekStart: nextWeekStart,
          dayOfWeek: day,
          shiftType: "OR",
          shifts: [...shiftOptions],
          isLocked: false,
        },
      });
    }
  }
  console.log("  ✓ Schedule registrations (8/10 registered)");

  // ============================================================
  // 7. ATTENDANCE RECORDS — January 2026 (full month) + Feb 1-6
  // ============================================================

  const SHIFT_TIMES: Record<string, { start: string; end: string; baseIn: [number, number]; baseOut: [number, number] }> = {
    MORNING:   { start: "07:00", end: "12:00", baseIn: [6, 55], baseOut: [12, 5] },
    AFTERNOON: { start: "12:00", end: "17:00", baseIn: [11, 55], baseOut: [17, 5] },
    EVENING:   { start: "17:00", end: "22:00", baseIn: [16, 55], baseOut: [22, 5] },
  };

  // Generate attendance for a date range
  async function generateAttendance(startDate: Date, endDate: Date) {
    const current = new Date(startDate);
    let totalCreated = 0;

    while (current <= endDate) {
      const dayOfWeek = current.getDay(); // 0=Sun, 1=Mon...
      const dayName = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][dayOfWeek];

      // Find assignments for this day
      const dayAssignments = assignmentPlan.filter((a) => a.day === dayName);

      for (const assignment of dayAssignments) {
        const empId = empMap[assignment.empCode];
        const shiftConfig = SHIFT_TIMES[assignment.shift];

        // Skip some days randomly (absent ~5%)
        if (Math.random() < 0.05) continue;

        // Determine if late
        const isLateRoll = Math.random();
        let clockIn: string;
        let lateMinutes = 0;
        let isLate = false;
        let isEarlyBird = false;

        if (isLateRoll < 0.15) {
          // 15% chance late
          lateMinutes = randomBetween(5, 30);
          const [bH, bM] = shiftConfig.baseIn;
          const totalMin = bH * 60 + bM + 5 + lateMinutes; // shift start + grace + late
          clockIn = `${String(Math.floor(totalMin / 60)).padStart(2, "0")}:${String(totalMin % 60).padStart(2, "0")}`;
          isLate = true;
        } else if (assignment.shift === "MORNING" && isLateRoll < 0.45) {
          // Morning early bird (before 06:55)
          clockIn = randomTime(6, 48, 3);
          isEarlyBird = true;
        } else {
          // Normal on-time
          clockIn = randomTime(shiftConfig.baseIn[0], shiftConfig.baseIn[1], 3);
        }

        const clockOut = randomTime(shiftConfig.baseOut[0], shiftConfig.baseOut[1], 8);
        const actualHours = 4.5 + Math.random() * 1;

        const dateToUse = new Date(current);
        dateToUse.setHours(0, 0, 0, 0);

        try {
          await prisma.attendanceRecord.create({
            data: {
              employeeId: empId,
              date: dateToUse,
              clockIn,
              clockOut,
              assignedShift: assignment.shift,
              shiftStart: shiftConfig.start,
              shiftEnd: shiftConfig.end,
              actualHours: Math.round(actualHours * 10) / 10,
              isLate,
              lateMinutes,
              isEarlyBird,
              status: isLate ? "LATE" : "NORMAL",
            },
          });
          totalCreated++;
        } catch {
          // unique constraint — skip duplicate
        }
      }

      current.setDate(current.getDate() + 1);
    }
    return totalCreated;
  }

  // January 2026 — Skip Tet holidays (Jan 27-30)
  const janCount = await generateAttendance(d(2026, 1, 1), d(2026, 1, 26));
  const janCount2 = await generateAttendance(d(2026, 1, 31), d(2026, 1, 31));

  // February 2026 (Feb 1-6, today is Feb 7 Sat)
  const febCount = await generateAttendance(d(2026, 2, 1), d(2026, 2, 6));

  console.log(`  ✓ ${janCount + janCount2 + febCount} attendance records (Jan + Feb)`);

  // ============================================================
  // 8. EXEMPLARY POINTS (early birds get points)
  // ============================================================
  const earlyBirds = await prisma.attendanceRecord.findMany({
    where: { isEarlyBird: true },
    select: { employeeId: true, date: true },
  });

  let exemplaryCount = 0;
  for (const eb of earlyBirds) {
    try {
      await prisma.exemplaryPoint.create({
        data: {
          employeeId: eb.employeeId,
          date: eb.date,
          points: 1,
          reason: "Đi sớm trước 06:55",
        },
      });
      exemplaryCount++;
    } catch {
      // unique constraint
    }
  }
  console.log(`  ✓ ${exemplaryCount} exemplary points`);

  // ============================================================
  // 9. PENALTIES — based on late attendance
  // ============================================================
  const lateRecords = await prisma.attendanceRecord.findMany({
    where: { isLate: true },
    orderBy: [{ employeeId: "asc" }, { date: "asc" }],
    select: { id: true, employeeId: true, date: true, lateMinutes: true },
  });

  // Track late count per employee per month
  const lateCounts: Record<string, number> = {}; // empId-month -> count
  let penaltyCount = 0;

  for (const rec of lateRecords) {
    const monthKey = `${rec.employeeId}-${rec.date.getFullYear()}-${rec.date.getMonth()}`;
    const monthStart = new Date(rec.date.getFullYear(), rec.date.getMonth(), 1);
    lateCounts[monthKey] = (lateCounts[monthKey] || 0) + 1;
    const count = lateCounts[monthKey];

    let amount = 0;
    let type: "REMINDER" | "WARNING" | "PENALTY" = "REMINDER";

    if (count === 1) {
      type = "REMINDER";
      amount = 0;
    } else if (count === 2) {
      type = "WARNING";
      amount = 50000;
    } else {
      type = "PENALTY";
      amount = 100000;
    }

    await prisma.penalty.create({
      data: {
        employeeId: rec.employeeId,
        attendanceId: rec.id,
        month: monthStart,
        lateCount: count,
        lateMinutes: rec.lateMinutes,
        penaltyAmount: amount,
        notificationType: type,
        notificationSent: true,
      },
    });
    penaltyCount++;
  }
  console.log(`  ✓ ${penaltyCount} penalties`);

  // ============================================================
  // 10. PENALTY FUND — last 6 months
  // ============================================================
  const now = new Date();

  for (let m = 5; m >= 0; m--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - m, 1);

    // Sum penalties for this month
    const monthPenalties = await prisma.penalty.aggregate({
      where: { month: monthStart, penaltyAmount: { gt: 0 } },
      _sum: { penaltyAmount: true },
    });
    const totalAmount = monthPenalties._sum.penaltyAmount || (m > 1 ? randomBetween(100, 500) * 1000 : 0);

    // Find top contributor
    const topPenalties = await prisma.penalty.groupBy({
      by: ["employeeId"],
      where: { month: monthStart, penaltyAmount: { gt: 0 } },
      _sum: { penaltyAmount: true },
      orderBy: { _sum: { penaltyAmount: "desc" } },
      take: 1,
    });

    await prisma.penaltyFund.create({
      data: {
        month: monthStart,
        totalAmount: totalAmount,
        topContributorId: topPenalties[0]?.employeeId || null,
        isCelebrated: m > 0,
      },
    });
  }
  console.log("  ✓ Penalty fund (6 months)");

  // ============================================================
  // 11. PAYROLL — January 2026 (full month, CONFIRMED)
  // ============================================================
  const janStart = d(2026, 1, 1);

  for (const emp of employeeData) {
    const empId = empMap[emp.code];

    // Get attendance summary
    const janRecords = await prisma.attendanceRecord.findMany({
      where: {
        employeeId: empId,
        date: { gte: d(2026, 1, 1), lte: d(2026, 1, 31) },
      },
    });

    if (janRecords.length === 0) continue;

    const totalHours = janRecords.reduce((s, r) => s + r.actualHours, 0);
    const totalDays = janRecords.length;
    const holidayRecords = janRecords.filter(
      (r) => r.date.getDate() === 1 // Jan 1 = holiday
    );
    const holidayHours = holidayRecords.reduce((s, r) => s + r.actualHours, 0);

    const normalPay = Math.round((totalHours - holidayHours) * emp.rate * emp.ratio);
    const holidayPay = Math.round(holidayHours * emp.rate * emp.ratio * 2);
    const mealDays = emp.meal ? janRecords.filter((r) => r.actualHours >= 8 || (r.actualHours >= 4.5 && emp.meal)).length : 0;
    const mealAllowance = mealDays * 25000;

    // Get penalties
    const janPenalties = await prisma.penalty.aggregate({
      where: { employeeId: empId, month: janStart, penaltyAmount: { gt: 0 } },
      _sum: { penaltyAmount: true },
    });
    const totalPenalty = janPenalties._sum.penaltyAmount || 0;

    const grossPay = normalPay + holidayPay + mealAllowance;
    const netPay = grossPay - totalPenalty;

    const payroll = await prisma.payroll.create({
      data: {
        employeeId: empId,
        month: janStart,
        totalHours: Math.round(totalHours * 10) / 10,
        totalWorkingDays: totalDays,
        holidayHours: Math.round(holidayHours * 10) / 10,
        normalPay,
        holidayPay,
        mealAllowance,
        totalPenalty,
        totalBonus: 0,
        advancePaid: 0,
        grossPay,
        netPay,
        status: "CONFIRMED",
        confirmedBy: "Boss Quán",
        confirmedAt: d(2026, 2, 1),
      },
    });

    // Add some adjustments for variety
    if (emp.code === "NV01") {
      await prisma.payrollAdjustment.create({
        data: {
          payrollId: payroll.id,
          employeeId: empId,
          type: "BONUS",
          description: "Thưởng NV xuất sắc tháng",
          amount: 200000,
          createdBy: "Boss Quán",
        },
      });
      await prisma.payroll.update({
        where: { id: payroll.id },
        data: { totalBonus: 200000, netPay: netPay + 200000 },
      });
    }
    if (emp.code === "NV04") {
      await prisma.payrollAdjustment.create({
        data: {
          payrollId: payroll.id,
          employeeId: empId,
          type: "ADVANCE",
          description: "Tạm ứng đầu tháng",
          amount: 500000,
          createdBy: "Boss Quán",
        },
      });
      await prisma.payroll.update({
        where: { id: payroll.id },
        data: { advancePaid: 500000, netPay: netPay - 500000 },
      });
    }
    if (emp.code === "NV09") {
      await prisma.payrollAdjustment.create({
        data: {
          payrollId: payroll.id,
          employeeId: empId,
          type: "BONUS",
          description: "Phụ cấp quản lý",
          amount: 500000,
          createdBy: "Boss Quán",
        },
      });
      await prisma.payroll.update({
        where: { id: payroll.id },
        data: { totalBonus: 500000, netPay: netPay + 500000 },
      });
    }
  }
  console.log("  ✓ January payroll (CONFIRMED) + adjustments");

  // ============================================================
  // 12. PAYROLL — February 2026 (partial month, DRAFT)
  // ============================================================
  const febStart = d(2026, 2, 1);

  for (const emp of employeeData) {
    const empId = empMap[emp.code];

    const febRecords = await prisma.attendanceRecord.findMany({
      where: {
        employeeId: empId,
        date: { gte: d(2026, 2, 1), lte: d(2026, 2, 6) },
      },
    });

    if (febRecords.length === 0) continue;

    const totalHours = febRecords.reduce((s, r) => s + r.actualHours, 0);
    const totalDays = febRecords.length;
    const normalPay = Math.round(totalHours * emp.rate * emp.ratio);
    const mealDays = emp.meal ? febRecords.filter((r) => r.actualHours >= 4.5).length : 0;
    const mealAllowance = mealDays * 25000;

    const febPenalties = await prisma.penalty.aggregate({
      where: { employeeId: empId, month: febStart, penaltyAmount: { gt: 0 } },
      _sum: { penaltyAmount: true },
    });
    const totalPenalty = febPenalties._sum.penaltyAmount || 0;
    const grossPay = normalPay + mealAllowance;
    const netPay = grossPay - totalPenalty;

    await prisma.payroll.create({
      data: {
        employeeId: empId,
        month: febStart,
        totalHours: Math.round(totalHours * 10) / 10,
        totalWorkingDays: totalDays,
        holidayHours: 0,
        normalPay,
        holidayPay: 0,
        mealAllowance,
        totalPenalty,
        totalBonus: 0,
        advancePaid: 0,
        grossPay,
        netPay,
        status: "DRAFT",
      },
    });
  }
  console.log("  ✓ February payroll (DRAFT, partial)");

  // ============================================================
  // 13. NOTIFICATIONS — recent activity
  // ============================================================
  const notifData = [
    { empCode: "NV01", type: "SCHEDULE_APPROVED", title: "Lịch tuần đã duyệt", message: "Lịch làm việc tuần 03/02-09/02 đã được duyệt.", channel: "EMAIL" as const },
    { empCode: "NV02", type: "PENALTY_REMINDER", title: "Nhắc nhở đi muộn", message: "Bạn đã đi muộn lần 1 trong tháng. Lần sau sẽ bị phạt 50,000đ.", channel: "BOTH" as const },
    { empCode: "NV03", type: "REGISTRATION_REMIND", title: "Nhắc đăng ký lịch", message: "Hạn đăng ký lịch tuần sau: Thứ 7 18:00. Vui lòng đăng ký sớm!", channel: "EMAIL" as const },
    { empCode: "NV04", type: "PAYROLL_CONFIRMED", title: "Lương tháng 1 đã xác nhận", message: "Lương tháng 1/2026 đã được xác nhận. Vui lòng kiểm tra chi tiết.", channel: "EMAIL" as const },
    { empCode: "NV05", type: "PENALTY_WARNING", title: "Cảnh báo phạt", message: "Bạn đã đi muộn lần 2 trong tháng. Phạt 50,000đ.", channel: "BOTH" as const },
    { empCode: "NV06", type: "SCHEDULE_APPROVED", title: "Lịch tuần đã duyệt", message: "Lịch làm việc tuần 03/02-09/02 đã được duyệt.", channel: "EMAIL" as const },
    { empCode: "NV07", type: "EXEMPLARY_AWARD", title: "Chúc mừng gương mẫu!", message: "Bạn đứng top 2 BXH gương mẫu tháng 1. Thưởng 1 ly đồ uống!", channel: "BOTH" as const },
    { empCode: "NV08", type: "REGISTRATION_REMIND", title: "Nhắc đăng ký lịch", message: "Hạn đăng ký lịch tuần sau: Thứ 7 18:00.", channel: "EMAIL" as const },
    { empCode: "NV09", type: "MONTHLY_SUMMARY", title: "Tổng kết tháng 1", message: "Tổng: 10 NV, 1200h công, 5 vi phạm, quỹ phạt 250,000đ.", channel: "EMAIL" as const },
    { empCode: "NV01", type: "EXEMPLARY_AWARD", title: "Chúc mừng gương mẫu!", message: "Bạn đứng top 1 BXH gương mẫu tháng 1. Thưởng 1 ly đồ uống!", channel: "BOTH" as const },
    { empCode: "NV03", type: "PENALTY_PENALTY", title: "Phạt đi muộn", message: "Bạn đã đi muộn lần 3+. Phạt 100,000đ.", channel: "BOTH" as const },
    { empCode: "NV10", type: "REGISTRATION_REMIND", title: "Nhắc đăng ký lịch", message: "Bạn chưa đăng ký lịch tuần sau. Hạn: Thứ 7 18:00.", channel: "EMAIL" as const },
  ];

  for (let i = 0; i < notifData.length; i++) {
    const n = notifData[i];
    await prisma.notification.create({
      data: {
        employeeId: empMap[n.empCode],
        channel: n.channel,
        type: n.type,
        title: n.title,
        message: n.message,
        sentAt: new Date(Date.now() - (notifData.length - i) * 3600000), // spread over last N hours
        status: "SENT",
      },
    });
  }
  console.log("  ✓ 12 notifications");

  // ============================================================
  // SUMMARY
  // ============================================================
  console.log("\n✅ Seeding complete!");
  console.log("────────────────────────────────────────");
  console.log("  Boss login:     boss@latafe.com / boss123456");
  console.log("  Employee login: nv01@latafe.com / nhanvien123");
  console.log("────────────────────────────────────────");

  // Print counts
  const counts = {
    employees: await prisma.employee.count(),
    users: await prisma.user.count(),
    schedules: await prisma.weeklySchedule.count(),
    assignments: await prisma.scheduleAssignment.count(),
    registrations: await prisma.scheduleRegistration.count(),
    attendance: await prisma.attendanceRecord.count(),
    penalties: await prisma.penalty.count(),
    penaltyFunds: await prisma.penaltyFund.count(),
    exemplary: await prisma.exemplaryPoint.count(),
    payrolls: await prisma.payroll.count(),
    adjustments: await prisma.payrollAdjustment.count(),
    holidays: await prisma.holiday.count(),
    notifications: await prisma.notification.count(),
  };
  console.log("\n  Data counts:");
  for (const [k, v] of Object.entries(counts)) {
    console.log(`    ${k}: ${v}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
