import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { callAI, parseJSONFromAI, isAIAvailable } from "@/lib/ai-client";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { prisma } from "@/lib/prisma";
import {
  prepAttendanceSummary,
  prepPayrollSummary,
} from "@/lib/ai-data-prep";
import { format, startOfMonth, subMonths } from "date-fns";

// POST /api/ai/payroll-review
export async function POST(request: NextRequest) {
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
    const body = await request.json();
    const { month } = body as { month: string };

    if (!month) {
      return NextResponse.json(
        { error: "month là bắt buộc" },
        { status: 400 }
      );
    }

    const monthDate = new Date(month);
    const monthStart = startOfMonth(monthDate);
    const prevMonthStart = startOfMonth(subMonths(monthDate, 1));
    const nextMonthStart = startOfMonth(subMonths(monthDate, -1));
    const monthLabel = format(monthStart, "MM/yyyy");
    const prevMonthLabel = format(prevMonthStart, "MM/yyyy");

    // Fetch payrolls for target month and previous month, plus attendance
    const [currentPayrolls, prevPayrolls, attendance] = await Promise.all([
      prisma.payroll.findMany({
        where: { month: monthStart },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              employeeCode: true,
              type: true,
              salaryRate: true,
              status: true,
            },
          },
        },
        orderBy: { employee: { employeeCode: "asc" } },
      }),
      prisma.payroll.findMany({
        where: { month: prevMonthStart },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              employeeCode: true,
              type: true,
              salaryRate: true,
              status: true,
            },
          },
        },
        orderBy: { employee: { employeeCode: "asc" } },
      }),
      prisma.attendanceRecord.findMany({
        where: {
          date: { gte: monthStart, lt: nextMonthStart },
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
    ]);

    if (currentPayrolls.length === 0) {
      return NextResponse.json(
        { error: `Không có dữ liệu lương tháng ${monthLabel}` },
        { status: 404 }
      );
    }

    // Build compact data for AI
    const dataSections = [
      `BANG LUONG THANG ${monthLabel}:\n${prepPayrollSummary(currentPayrolls)}`,
      prevPayrolls.length > 0
        ? `BANG LUONG THANG TRUOC ${prevMonthLabel}:\n${prepPayrollSummary(prevPayrolls)}`
        : "",
      prepAttendanceSummary(attendance, monthLabel),
    ]
      .filter(Boolean)
      .join("\n\n---\n\n");

    const userMessage = `REVIEW LUONG THANG: ${monthLabel}\n\n${dataSections}`;

    const result = await callAI({
      system: AI_PROMPTS.PAYROLL_REVIEW,
      userMessage,
      maxTokens: 2500,
    });

    if (!result) {
      return NextResponse.json(
        { error: "AI không trả về kết quả. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    const review = parseJSONFromAI(result.content);

    if (!review) {
      return NextResponse.json(
        { error: "Không thể parse kết quả AI. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    return NextResponse.json({ review, usage: result.usage });
  } catch (error) {
    console.error("Payroll review AI error:", error);
    return NextResponse.json(
      { error: "Lỗi xử lý AI payroll review" },
      { status: 500 }
    );
  }
}
