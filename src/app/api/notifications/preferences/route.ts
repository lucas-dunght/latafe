import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_PREF = {
  channels: { zalo: true, email: true },
  types: {
    REGISTRATION_OPEN: true,
    REGISTRATION_REMIND: true,
    REGISTRATION_LOCKED: true,
    SCHEDULE_APPROVED: true,
    LATE_REMINDER: true,
    LATE_WARNING: true,
    LATE_PENALTY: true,
    MONTHLY_SUMMARY: true,
    PAYROLL_CONFIRMED: true,
    EXEMPLARY_AWARD: true,
    FUND_TOP_CONTRIBUTOR: true,
  },
};

// GET /api/notifications/preferences
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const employeeId = session.user.employeeId || session.user.email;
  const config = await prisma.systemConfig.findUnique({
    where: { key: `notification_pref_${employeeId}` },
  });

  if (config) {
    try {
      return NextResponse.json(JSON.parse(config.value));
    } catch {
      // fallback
    }
  }

  return NextResponse.json(DEFAULT_PREF);
}

// PUT /api/notifications/preferences
export async function PUT(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const employeeId = session.user.employeeId || session.user.email;
  const key = `notification_pref_${employeeId}`;

  // Merge with existing
  const existing = await prisma.systemConfig.findUnique({ where: { key } });
  let current = DEFAULT_PREF;
  if (existing) {
    try {
      current = JSON.parse(existing.value);
    } catch {
      // ignore
    }
  }

  const merged = {
    channels: { ...current.channels, ...body.channels },
    types: { ...current.types, ...body.types },
  };

  await prisma.systemConfig.upsert({
    where: { key },
    update: { value: JSON.stringify(merged) },
    create: { key, value: JSON.stringify(merged) },
  });

  return NextResponse.json(merged);
}
