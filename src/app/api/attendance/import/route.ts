import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { parseAttendanceExcel } from "@/lib/attendance-parser";

// POST /api/attendance/import — Upload & parse Excel (preview only, no save)
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "Chưa chọn file" },
        { status: 400 }
      );
    }

    // Check file type
    const name = file.name.toLowerCase();
    if (!name.endsWith(".xlsx") && !name.endsWith(".xls")) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ file .xlsx hoặc .xls" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = parseAttendanceExcel(buffer);

    return NextResponse.json({
      records: result.records.map((r) => ({
        ...r,
        date: r.date.toISOString(),
      })),
      format: result.format,
      warnings: result.warnings,
      unmapped: result.unmapped,
      headers: result.headers,
      columnMapping: result.columnMapping,
      previewRows: result.previewRows,
      totalRecords: result.records.length,
    });
  } catch (error) {
    console.error("Import error:", error);
    return NextResponse.json(
      { error: "Lỗi đọc file Excel" },
      { status: 500 }
    );
  }
}
