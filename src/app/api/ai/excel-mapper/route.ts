import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { callAI, parseJSONFromAI, isAIAvailable } from "@/lib/ai-client";
import { AI_PROMPTS } from "@/lib/ai-prompts";

// POST /api/ai/excel-mapper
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
    const { headers, sampleRows } = body as {
      headers: string[];
      sampleRows: string[][];
    };

    if (!headers || !Array.isArray(headers) || headers.length === 0) {
      return NextResponse.json(
        { error: "headers là bắt buộc và phải là mảng không rỗng" },
        { status: 400 }
      );
    }

    const userMessage = [
      `HEADERS: ${JSON.stringify(headers)}`,
      sampleRows && sampleRows.length > 0
        ? `SAMPLE DATA (${sampleRows.length} rows):\n${sampleRows.map((row) => row.join(" | ")).join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const result = await callAI({
      system: AI_PROMPTS.EXCEL_MAPPER,
      userMessage,
    });

    if (!result) {
      return NextResponse.json(
        { error: "AI không trả về kết quả. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    const mapping = parseJSONFromAI(result.content);

    if (!mapping) {
      return NextResponse.json(
        { error: "Không thể parse kết quả AI. Vui lòng thử lại." },
        { status: 500 }
      );
    }

    return NextResponse.json({ mapping, usage: result.usage });
  } catch (error) {
    console.error("Excel mapper AI error:", error);
    return NextResponse.json(
      { error: "Lỗi xử lý AI excel mapper" },
      { status: 500 }
    );
  }
}
