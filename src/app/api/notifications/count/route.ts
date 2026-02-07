import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/notifications/count — Unread count for bell badge
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    createdAt: { gte: sevenDaysAgo },
  };

  if (session.user.role !== "BOSS") {
    where.employeeId = session.user.employeeId;
  }

  const readConfig = await prisma.systemConfig.findUnique({
    where: {
      key: `notifications_read_${session.user.employeeId || session.user.email}`,
    },
  });
  const readIds: string[] = readConfig ? JSON.parse(readConfig.value) : [];

  if (readIds.length > 0) {
    where.id = { notIn: readIds };
  }

  const unread = await prisma.notification.count({ where });

  return NextResponse.json({ unread });
}
