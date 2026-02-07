import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { callAI, parseJSONFromAI, isAIAvailable } from "@/lib/ai-client";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { prisma } from "@/lib/prisma";
import {
  prepEmployees,
  prepAttendanceSummary,
  prepPayrollSummary,
  prepPenaltySummary,
} from "@/lib/ai-data-prep";
import { format, startOfMonth, subMonths } from "date-fns";

// POST /api/ai/anomaly-scan
export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== "BOSS") {
    return NextResponse.json(
      { error: "Forbidden: Chỉ Boss mới được sử dụng tính năng AI" },
      { status: 403 }
    );
  }

  if (!(await isAIAvailable())) {
    return NextResponse.json(
      { error: "AI không khả dụng. Vui lòng cấu hình API Key trong Cài đặt → Tài khoản." },
      { status: 503 }
    );
  }

  try {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const prevMonthStart = startOfMonth(subMonths(now, 1));
    const twoMonthsAgoStart = startOfMonth(subMonths(now, 2));
    const currentMonthLabel = format(currentMonthStart, "MM/yyyy");
    const prevMonthLabel = format(prevMonthStart, "MM/yyyy");

    // Fetch all data for last 2 months in parallel
    const [
      employees,
      attendance,
      penalties,
      currentPayrolls,
      prevPayrolls,
    ] = await Promise.all([
      prisma.employee.findMany({
        where: { isActive: true },
        orderBy: { employeeCode: "asc" },
      }),
      prisma.attendanceRecord.findMany({
        where: {
          date: { gte: twoMonthsAgoStart },
        },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              employeeCode: true,
              type: true,
            },
          },
        },
        orderBy: { date: "asc" },
      }),
      prisma.penalty.findMany({
        where: {
          month: { gte: twoMonthsAgoStart },
        },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              employeeCode: true,
              type: true,
            },
          },
        },
      }),
      prisma.payroll.findMany({
        where: { month: currentMonthStart },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              employeeCode: true,
              type: true,
              salaryRate: true,
            },
          },
        },
      }),
      prisma.payroll.findMany({
        where: { month: { gte: twoMonthsAgoStart, lt: currentMonthStart } },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              employeeCode: true,
              type: true,
              salaryRate: true,
            },
          },
        },
      }),
    ]);

    // Split attendance by month for clearer context
    const currentMonthAttendance = attendance.filter(
      (r) => new Date(r.date) >= currentMonthStart
    );
    const prevMonthAttendance = attendance.filter(
      (r) => new Date(r.date) >= prevMonthStart && new Date(r.date) < currentMonthStart
    );

    // Split penalties by month
    const currentPenalties = penalties.filter(
      (p) => new Date(p.month).getTime() === currentMonthStart.getTime()
    );
    const prevPenalties = penalties.filter(
      (p) => new Date(p.month).getTime() === prevMonthStart.getTime()
    );

    // Build compact data
    const dataSections = [
      prepEmployees(employees),
      prepAttendanceSummary(currentMonthAttendance, `tháng này ${currentMonthLabel}`),
      prepAttendanceSummary(prevMonthAttendance, `tháng trước ${prevMonthLabel}`),
      currentPenalties.length > 0
        ? `PHẠT THÁNG NÀY:\n${prepPenaltySummary(currentPenalties)}`
        : "",
      prevPenalties.length > 0
        ? `PHẠT THÁNG TRƯỚC:\n${prepPenaltySummary(prevPenalties)}`
        : "",
      currentPayrolls.length > 0
        ? `LƯƠNG THÁNG NÀY:\n${prepPayrollSummary(currentPayrolls)}`
        : "",
      prevPayrolls.length > 0
        ? `LƯƠNG THÁNG TRƯỚC:\n${prepPayrollSummary(prevPayrolls)}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n---\n\n");

    const userMessage = `NGAY SCAN: ${format(now, "dd/MM/yyyy")}\n\n${dataSections}`;

    const result = await callAI({
      system: AI_PROMPTS.ANOMALY_SCAN,
      userMessage,
      maxTokens: 2500,
    });

    if (!result) {
      return NextResponse.json(
        { error: "AI không trả về kết quả. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    const alerts = parseJSONFromAI<unknown[]>(result.content);

    if (!alerts) {
      return NextResponse.json(
        { error: "Không thể parse kết quả AI. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    return NextResponse.json({ alerts, usage: result.usage });
  } catch (error) {
    console.error("Anomaly scan AI error:", error);
    return NextResponse.json(
      { error: "Lỗi xử lý AI anomaly scan" },
      { status: 500 }
    );
  }
}
