import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/holidays
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));

  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year, 11, 31, 23, 59, 59);

  const holidays = await prisma.holiday.findMany({
    where: { date: { gte: startOfYear, lte: endOfYear } },
    orderBy: { date: "asc" },
  });

  return NextResponse.json({ holidays });
}

// POST /api/holidays
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { date, name, multiplier } = body;

  if (!date || !name) {
    return NextResponse.json({ error: "Thiếu thông tin" }, { status: 400 });
  }

  const holiday = await prisma.holiday.create({
    data: {
      date: new Date(date),
      name,
      multiplier: multiplier || 3.0,
      createdBy: session.user.email || "boss",
    },
  });

  return NextResponse.json({ data: holiday });
}
