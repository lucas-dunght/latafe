import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aggregateDashboard } from "@/lib/dashboard-aggregator";

// GET /api/dashboard
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await aggregateDashboard();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json(
      { error: "Lỗi tải dashboard" },
      { status: 500 }
    );
  }
}
