import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  buildAttendanceReport,
  buildPayrollReport,
  buildPenaltyReport,
  buildScheduleReport,
} from "@/lib/export-utils";

const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Sáng",
  AFTERNOON: "Chiều",
  EVENING: "Tối",
};

const STATUS_LABELS: Record<string, string> = {
  ON_TIME: "Đúng giờ",
  LATE: "Đi muộn",
  ABSENT: "Vắng",
  EARLY_BIRD: "Gương mẫu",
};

const TYPE_LABELS: Record<string, string> = {
  FULL_TIME: "FT",
  PART_TIME: "PT",
  MANAGER: "QL",
};

const DAY_LABELS: Record<string, string> = {
  MON: "T2",
  TUE: "T3",
  WED: "T4",
  THU: "T5",
  FRI: "T6",
  SAT: "T7",
  SUN: "CN",
};

// GET /api/reports/export?type=attendance|payroll|penalty|schedule&month=...&weekStart=...
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const type = searchParams.get("type");
  const month = searchParams.get("month");
  const weekStart = searchParams.get("weekStart");

  if (!type) {
    return NextResponse.json({ error: "type is required" }, { status: 400 });
  }

  try {
    let buf: Buffer;
    let filename: string;

    switch (type) {
      case "attendance": {
        if (!month) {
          return NextResponse.json(
            { error: "month is required" },
            { status: 400 }
          );
        }
        const monthDate = new Date(month);
        const startOfMonth = new Date(
          monthDate.getFullYear(),
          monthDate.getMonth(),
          1
        );
        const endOfMonth = new Date(
          monthDate.getFullYear(),
          monthDate.getMonth() + 1,
          0,
          23,
          59,
          59
        );

        const records = await prisma.attendanceRecord.findMany({
          where: { date: { gte: startOfMonth, lte: endOfMonth } },
          include: {
            employee: { select: { employeeCode: true, name: true } },
          },
          orderBy: [
            { employee: { employeeCode: "asc" } },
            { date: "asc" },
          ],
        });

        // Build summary by employee
        const empMap = new Map<
          string,
          {
            employeeCode: string;
            name: string;
            totalShifts: number;
            totalHours: number;
            lateCount: number;
            absentCount: number;
            earlyBirdCount: number;
          }
        >();

        for (const r of records) {
          if (!empMap.has(r.employeeId)) {
            empMap.set(r.employeeId, {
              employeeCode: r.employee.employeeCode,
              name: r.employee.name,
              totalShifts: 0,
              totalHours: 0,
              lateCount: 0,
              absentCount: 0,
              earlyBirdCount: 0,
            });
          }
          const e = empMap.get(r.employeeId)!;
          e.totalShifts++;
          e.totalHours += r.actualHours;
          if (r.isLate) e.lateCount++;
          if (r.status === "ABSENT") e.absentCount++;
          if (r.isEarlyBird) e.earlyBirdCount++;
        }

        const summary = Array.from(empMap.values());

        const details = records.map((r) => ({
          employeeCode: r.employee.employeeCode,
          name: r.employee.name,
          date: new Date(r.date).toLocaleDateString("vi-VN"),
          shift: SHIFT_LABELS[r.assignedShift] || r.assignedShift,
          clockIn: r.clockIn || "—",
          clockOut: r.clockOut || "—",
          actualHours: r.actualHours,
          status: STATUS_LABELS[r.status] || r.status,
        }));

        buf = buildAttendanceReport(summary, details);
        const m = monthDate.getMonth() + 1;
        const y = monthDate.getFullYear();
        filename = `ChamCong_${String(m).padStart(2, "0")}_${y}.xlsx`;
        break;
      }

      case "payroll": {
        if (!month) {
          return NextResponse.json(
            { error: "month is required" },
            { status: 400 }
          );
        }
        const monthDate = new Date(month);
        const startOfMonth = new Date(
          monthDate.getFullYear(),
          monthDate.getMonth(),
          1
        );

        const payrolls = await prisma.payroll.findMany({
          where: { month: startOfMonth },
          include: {
            employee: {
              select: { employeeCode: true, name: true, type: true },
            },
          },
          orderBy: { employee: { employeeCode: "asc" } },
        });

        const rows = payrolls.map((p) => ({
          employeeCode: p.employee.employeeCode,
          name: p.employee.name,
          type: TYPE_LABELS[p.employee.type] || p.employee.type,
          totalHours: p.totalHours,
          normalPay: p.normalPay,
          holidayPay: p.holidayPay,
          mealAllowance: p.mealAllowance,
          latePenalty: -p.totalPenalty,
          otherPenalty: 0,
          totalBonus: p.totalBonus,
          advancePaid: -p.advancePaid,
          netPay: p.netPay,
        }));

        const totals = {
          employeeCode: "TỔNG",
          name: "",
          type: "",
          totalHours: payrolls.reduce((s, p) => s + p.totalHours, 0),
          normalPay: payrolls.reduce((s, p) => s + p.normalPay, 0),
          holidayPay: payrolls.reduce((s, p) => s + p.holidayPay, 0),
          mealAllowance: payrolls.reduce((s, p) => s + p.mealAllowance, 0),
          latePenalty: -payrolls.reduce((s, p) => s + p.totalPenalty, 0),
          otherPenalty: 0,
          totalBonus: payrolls.reduce((s, p) => s + p.totalBonus, 0),
          advancePaid: -payrolls.reduce((s, p) => s + p.advancePaid, 0),
          netPay: payrolls.reduce((s, p) => s + p.netPay, 0),
        };

        buf = buildPayrollReport(rows, totals);
        const m = monthDate.getMonth() + 1;
        const y = monthDate.getFullYear();
        filename = `BangLuong_${String(m).padStart(2, "0")}_${y}.xlsx`;
        break;
      }

      case "penalty": {
        if (!month) {
          return NextResponse.json(
            { error: "month is required" },
            { status: 400 }
          );
        }
        const monthDate = new Date(month);
        const startOfMonth = new Date(
          monthDate.getFullYear(),
          monthDate.getMonth(),
          1
        );

        const penalties = await prisma.penalty.findMany({
          where: { month: startOfMonth },
          include: {
            employee: { select: { employeeCode: true, name: true } },
            attendance: { select: { date: true, assignedShift: true } },
          },
          orderBy: [
            { employee: { employeeCode: "asc" } },
            { lateCount: "asc" },
          ],
        });

        const penaltyRows = penalties.map((p) => ({
          employeeCode: p.employee.employeeCode,
          name: p.employee.name,
          date: p.attendance
            ? new Date(p.attendance.date).toLocaleDateString("vi-VN")
            : "—",
          shift: p.attendance
            ? SHIFT_LABELS[p.attendance.assignedShift] || "—"
            : "—",
          lateMinutes: p.lateMinutes,
          lateCount: p.lateCount,
          penaltyAmount: p.penaltyAmount,
        }));

        // Summary by employee
        const empPenaltyMap = new Map<
          string,
          { name: string; lateCount: number; totalPenalty: number }
        >();
        for (const p of penalties) {
          if (!empPenaltyMap.has(p.employeeId)) {
            empPenaltyMap.set(p.employeeId, {
              name: p.employee.name,
              lateCount: 0,
              totalPenalty: 0,
            });
          }
          const e = empPenaltyMap.get(p.employeeId)!;
          e.lateCount++;
          e.totalPenalty += p.penaltyAmount;
        }
        const penaltySummary = Array.from(empPenaltyMap.values()).map((e) => ({
          ...e,
          status:
            e.lateCount >= 5
              ? "Nghiêm trọng"
              : e.lateCount >= 3
                ? "Theo dõi"
                : "Bình thường",
        }));

        const fund = await prisma.penaltyFund.findUnique({
          where: { month: startOfMonth },
        });

        let topContributorName = "—";
        if (fund?.topContributorId) {
          const topEmp = await prisma.employee.findUnique({
            where: { id: fund.topContributorId },
            select: { name: true },
          });
          topContributorName = topEmp?.name ?? "—";
        }

        buf = buildPenaltyReport(
          penaltyRows,
          penaltySummary,
          fund?.totalAmount ?? 0,
          topContributorName
        );
        const m = monthDate.getMonth() + 1;
        const y = monthDate.getFullYear();
        filename = `ViPham_${String(m).padStart(2, "0")}_${y}.xlsx`;
        break;
      }

      case "schedule": {
        if (!weekStart) {
          return NextResponse.json(
            { error: "weekStart is required" },
            { status: 400 }
          );
        }
        const weekDate = new Date(weekStart);
        const schedule = await prisma.weeklySchedule.findUnique({
          where: { weekStart: weekDate },
          include: {
            assignments: {
              include: {
                employee: {
                  select: { employeeCode: true, name: true },
                },
              },
              orderBy: [{ dayOfWeek: "asc" }, { shift: "asc" }],
            },
          },
        });

        if (!schedule) {
          return NextResponse.json(
            { error: "Schedule not found" },
            { status: 404 }
          );
        }

        // Build grid: Day | Shift | Employees
        const header = ["Ngày", "Ca", "Nhân viên"];
        const rows: string[][] = [header];

        const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
        const SHIFTS = ["MORNING", "AFTERNOON", "EVENING"];

        for (const day of DAYS) {
          for (const shift of SHIFTS) {
            const assigned = schedule.assignments.filter(
              (a) => a.dayOfWeek === day && a.shift === shift
            );
            const names = assigned
              .map(
                (a) => `${a.employee.employeeCode} ${a.employee.name}`
              )
              .join(", ");
            rows.push([
              DAY_LABELS[day] || day,
              SHIFT_LABELS[shift] || shift,
              names || "—",
            ]);
          }
        }

        buf = buildScheduleReport(rows);
        const wk = weekDate.toISOString().split("T")[0];
        filename = `LichTuan_${wk}.xlsx`;
        break;
      }

      default:
        return NextResponse.json(
          { error: "Invalid type. Must be: attendance, payroll, penalty, schedule" },
          { status: 400 }
        );
    }

    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json(
      { error: "Lỗi xuất báo cáo" },
      { status: 500 }
    );
  }
}
