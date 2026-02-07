import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { streamAI, isAIAvailable } from "@/lib/ai-client";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { prisma } from "@/lib/prisma";
import {
  prepEmployees,
  prepAttendanceSummary,
  prepPayrollSummary,
  prepPenaltySummary,
} from "@/lib/ai-data-prep";
import { format, startOfMonth, subMonths } from "date-fns";

// POST /api/ai/insights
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
    const { message, history } = body as {
      message: string;
      history?: { role: string; content: string }[];
    };

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "message là bắt buộc" },
        { status: 400 }
      );
    }

    // Determine date ranges
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const prevMonthStart = startOfMonth(subMonths(now, 1));
    const currentMonthLabel = format(currentMonthStart, "MM/yyyy");
    const prevMonthLabel = format(prevMonthStart, "MM/yyyy");

    // Fetch data in parallel
    const [employees, attendance, penalties, currentPayrolls, prevPayrolls] =
      await Promise.all([
        prisma.employee.findMany({
          where: { isActive: true },
          orderBy: { employeeCode: "asc" },
        }),
        prisma.attendanceRecord.findMany({
          where: {
            date: { gte: currentMonthStart },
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
        prisma.penalty.findMany({
          where: {
            month: currentMonthStart,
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
          where: { month: prevMonthStart },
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

    // Prep data into compact format
    const dataSections = [
      prepEmployees(employees),
      prepAttendanceSummary(attendance, currentMonthLabel),
      penalties.length > 0 ? prepPenaltySummary(penalties) : "",
      currentPayrolls.length > 0
        ? `LUONG THANG ${currentMonthLabel}:\n${prepPayrollSummary(currentPayrolls)}`
        : "",
      prevPayrolls.length > 0
        ? `LUONG THANG TRUOC ${prevMonthLabel}:\n${prepPayrollSummary(prevPayrolls)}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n---\n\n");

    // Build conversation context with history
    const contextMessage = `DU LIEU HIEN TAI (${format(now, "dd/MM/yyyy HH:mm")}):\n\n${dataSections}`;

    let userMessage = contextMessage + "\n\n---\n\nCAU HOI CUA BOSS:\n" + message;

    if (history && history.length > 0) {
      const historyText = history
        .map((h) => `${h.role === "user" ? "Boss" : "AI"}: ${h.content}`)
        .join("\n");
      userMessage =
        contextMessage +
        "\n\n---\n\nLICH SU HOI THOAI:\n" +
        historyText +
        "\n\n---\n\nCAU HOI MOI CUA BOSS:\n" +
        message;
    }

    const stream = await streamAI({
      system: AI_PROMPTS.INSIGHTS_CHAT,
      userMessage,
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Insights AI error:", error);
    return NextResponse.json(
      { error: "Lỗi xử lý AI insights" },
      { status: 500 }
    );
  }
}
