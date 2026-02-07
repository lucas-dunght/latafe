import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  calculatePenalties,
  DEFAULT_PENALTY_CONFIG,
} from "@/lib/penalty-engine";
import { sendNotification } from "@/lib/notification-sender";
import { formatCurrency } from "@/lib/constants";

// POST /api/penalties/calculate — Calculate penalties for a month
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { month } = body;

    if (!month) {
      return NextResponse.json({ error: "month is required" }, { status: 400 });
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

    // Check if attendance records exist
    const recordCount = await prisma.attendanceRecord.count({
      where: {
        date: { gte: startOfMonth, lte: endOfMonth },
      },
    });

    if (recordCount === 0) {
      return NextResponse.json(
        { error: "Chưa có dữ liệu chấm công tháng này. Import trước." },
        { status: 400 }
      );
    }

    // Fetch attendance records
    const attendanceRecords = await prisma.attendanceRecord.findMany({
      where: {
        date: { gte: startOfMonth, lte: endOfMonth },
      },
      select: {
        id: true,
        employeeId: true,
        date: true,
        isLate: true,
        lateMinutes: true,
        isEarlyBird: true,
        clockIn: true,
        clockOut: true,
        assignedShift: true,
      },
    });

    // Run penalty engine
    const result = calculatePenalties(
      attendanceRecords,
      startOfMonth,
      DEFAULT_PENALTY_CONFIG
    );

    // Upsert penalties (delete old ones for this month, then create)
    await prisma.penalty.deleteMany({
      where: {
        month: { gte: startOfMonth, lte: endOfMonth },
      },
    });

    for (const p of result.penalties) {
      await prisma.penalty.create({
        data: {
          employeeId: p.employeeId,
          attendanceId: p.attendanceId,
          month: p.month,
          lateCount: p.lateCount,
          lateMinutes: p.lateMinutes,
          penaltyAmount: p.penaltyAmount,
          notificationType: p.notificationType,
        },
      });
    }

    // Upsert penalty fund
    await prisma.penaltyFund.upsert({
      where: {
        month: startOfMonth,
      },
      create: {
        month: startOfMonth,
        totalAmount: result.fund.totalAmount,
        topContributorId: result.fund.topContributorId,
      },
      update: {
        totalAmount: result.fund.totalAmount,
        topContributorId: result.fund.topContributorId,
      },
    });

    // Upsert exemplary points
    for (const ep of result.exemplaryPoints) {
      await prisma.exemplaryPoint.upsert({
        where: {
          employeeId_date: {
            employeeId: ep.employeeId,
            date: ep.date,
          },
        },
        create: {
          employeeId: ep.employeeId,
          date: ep.date,
          points: ep.points,
          reason: ep.reason,
        },
        update: {
          points: ep.points,
        },
      });
    }

    // Create notifications and send via Zalo/Email
    const SHIFT_LABELS: Record<string, string> = { MORNING: "Sáng", AFTERNOON: "Chiều", EVENING: "Tối" };
    for (const p of result.penalties) {
      const att = attendanceRecords.find((a) => a.id === p.attendanceId);
      const dateStr = att ? new Date(att.date).toLocaleDateString("vi-VN") : "";
      const shiftStr = att ? SHIFT_LABELS[att.assignedShift] || att.assignedShift : "";

      // Map notification type to template type
      let templateType: "LATE_REMINDER" | "LATE_WARNING" | "LATE_PENALTY";
      if (p.notificationType === "REMINDER") templateType = "LATE_REMINDER";
      else if (p.notificationType === "WARNING") templateType = "LATE_WARNING";
      else templateType = "LATE_PENALTY";

      // Calculate total penalty for this employee this month
      const empPenalties = result.penalties.filter((ep) => ep.employeeId === p.employeeId);
      const totalPenalty = empPenalties.reduce((s, ep) => s + ep.penaltyAmount, 0);

      sendNotification({
        employeeId: p.employeeId,
        type: templateType,
        data: {
          date: dateStr,
          shift: shiftStr,
          lateMinutes: p.lateMinutes,
          lateCount: p.lateCount,
          penaltyFormatted: `${formatCurrency(p.penaltyAmount)}đ`,
          totalPenaltyFormatted: `${formatCurrency(totalPenalty)}đ`,
        },
      }).catch(console.error);
    }

    // Also create in-DB notifications (legacy)
    for (const n of result.notifications) {
      await prisma.notification.create({
        data: {
          employeeId: n.employeeId,
          type: n.type,
          title: n.title,
          message: n.message,
          channel: n.channel,
        },
      });
    }

    return NextResponse.json({
      penalties: result.penalties.length,
      fund: result.fund,
      exemplaryPoints: result.exemplaryPoints.length,
      leaderboard: result.leaderboard,
      notifications: result.notifications.length,
    });
  } catch (error) {
    console.error("Calculate penalties error:", error);
    return NextResponse.json(
      { error: "Lỗi tính phạt" },
      { status: 500 }
    );
  }
}
