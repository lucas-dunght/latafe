import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sendBulkNotification } from "@/lib/notification-sender";
import type { TemplateType } from "@/lib/notification-templates";

// POST /api/notifications/send — Trigger send (Boss or cron)
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  // Allow cron secret or Boss
  const authHeader = request.headers.get("authorization");
  const isCron =
    authHeader === `Bearer ${process.env.CRON_SECRET}` &&
    process.env.CRON_SECRET;

  if (!isCron && (!session || session.user.role !== "BOSS")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { type, employeeIds, data } = body;

    if (!type || !employeeIds || !Array.isArray(employeeIds)) {
      return NextResponse.json(
        { error: "type and employeeIds are required" },
        { status: 400 }
      );
    }

    const result = await sendBulkNotification({
      employeeIds,
      type: type as TemplateType,
      data: data || {},
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Send notification error:", error);
    return NextResponse.json(
      { error: "Lỗi gửi thông báo" },
      { status: 500 }
    );
  }
}
