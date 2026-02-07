import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/notifications — List notifications
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") || "1");
  const pageSize = parseInt(searchParams.get("pageSize") || "10");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};

  // NV sees only their own
  if (session.user.role !== "BOSS") {
    where.employeeId = session.user.employeeId;
  }

  if (status === "SENT") where.status = "SENT";
  else if (status === "FAILED") where.status = "FAILED";

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      include: {
        employee: { select: { name: true, employeeCode: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.notification.count({ where }),
  ]);

  // Count unread (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const readConfig = await prisma.systemConfig.findUnique({
    where: { key: `notifications_read_${session.user.employeeId || session.user.email}` },
  });
  const readIds: string[] = readConfig ? JSON.parse(readConfig.value) : [];

  const recentWhere = {
    ...where,
    createdAt: { gte: sevenDaysAgo },
    id: { notIn: readIds },
  };
  const unreadCount = await prisma.notification.count({ where: recentWhere });

  return NextResponse.json({
    notifications,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
    unreadCount,
  });
}

// POST /api/notifications — Mark as read
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { ids } = body;

  if (!ids || !Array.isArray(ids)) {
    return NextResponse.json({ error: "ids is required" }, { status: 400 });
  }

  const key = `notifications_read_${session.user.employeeId || session.user.email}`;
  const existing = await prisma.systemConfig.findUnique({ where: { key } });
  const readIds: string[] = existing ? JSON.parse(existing.value) : [];

  // Merge and keep last 200
  const merged = [...new Set([...readIds, ...ids])].slice(-200);

  await prisma.systemConfig.upsert({
    where: { key },
    update: { value: JSON.stringify(merged) },
    create: { key, value: JSON.stringify(merged) },
  });

  return NextResponse.json({ success: true });
}
