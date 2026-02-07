import { NextRequest, NextResponse } from "next/server";
import { handleMonthlySummary } from "@/lib/cron-handlers";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}` || !process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await handleMonthlySummary();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Cron monthly-summary error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
