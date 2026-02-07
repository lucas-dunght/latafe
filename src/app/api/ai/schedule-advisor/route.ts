import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { callAI, parseJSONFromAI, isAIAvailable } from "@/lib/ai-client";
import { AI_PROMPTS } from "@/lib/ai-prompts";
import { prisma } from "@/lib/prisma";
import {
  prepEmployees,
  prepRegistrations,
  prepAttendanceSummary,
  prepPenaltySummary,
} from "@/lib/ai-data-prep";
import { startOfMonth, subWeeks } from "date-fns";

// POST /api/ai/schedule-advisor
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
    const { weekStart } = body as { weekStart: string };

    if (!weekStart) {
      return NextResponse.json(
        { error: "weekStart là bắt buộc" },
        { status: 400 }
      );
    }

    const weekStartDate = new Date(weekStart);
    const fourWeeksAgo = subWeeks(weekStartDate, 4);
    const currentMonthStart = startOfMonth(new Date());

    // Fetch all required data in parallel
    const [employees, registrations, attendance, penalties] = await Promise.all([
      prisma.employee.findMany({
        where: { isActive: true },
        orderBy: { employeeCode: "asc" },
      }),
      prisma.scheduleRegistration.findMany({
        where: { weekStart: weekStartDate },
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
      prisma.attendanceRecord.findMany({
        where: {
          date: { gte: fourWeeksAgo, lt: weekStartDate },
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
        where: { month: currentMonthStart },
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

    // Build compact data for AI
    const dataSections = [
      prepEmployees(employees),
      prepRegistrations(registrations, employees),
      prepAttendanceSummary(attendance, "4 tuần gần nhất"),
      penalties.length > 0 ? prepPenaltySummary(penalties) : "",
    ]
      .filter(Boolean)
      .join("\n\n---\n\n");

    const userMessage = `TUAN: ${weekStart}\n\n${dataSections}`;

    const result = await callAI({
      system: AI_PROMPTS.SCHEDULE_ADVISOR,
      userMessage,
      maxTokens: 3000,
      temperature: 0.2,
    });

    if (!result) {
      return NextResponse.json(
        { error: "AI không trả về kết quả. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    const suggestion = parseJSONFromAI(result.content);

    if (!suggestion) {
      return NextResponse.json(
        { error: "Không thể parse kết quả AI. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    return NextResponse.json({ suggestion, usage: result.usage });
  } catch (error) {
    console.error("Schedule advisor AI error:", error);
    return NextResponse.json(
      { error: "Lỗi xử lý AI schedule advisor" },
      { status: 500 }
    );
  }
}
