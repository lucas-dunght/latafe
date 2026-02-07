import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/attendance/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const record = await prisma.attendanceRecord.findUnique({
    where: { id },
    include: {
      employee: {
        select: { id: true, name: true, employeeCode: true, type: true },
      },
    },
  });

  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Employees can only view their own
  if (
    session.user.role !== "BOSS" &&
    record.employeeId !== session.user.employeeId
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ data: record });
}

// PUT /api/attendance/[id] — Boss edit attendance record
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const record = await prisma.attendanceRecord.findUnique({
    where: { id },
  });

  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.attendanceRecord.update({
    where: { id },
    data: {
      clockIn: body.clockIn ?? undefined,
      clockOut: body.clockOut ?? undefined,
      actualHours: body.actualHours ?? undefined,
      isLate: body.isLate ?? undefined,
      lateMinutes: body.lateMinutes ?? undefined,
      status: body.status ?? undefined,
    },
    include: {
      employee: {
        select: { id: true, name: true, employeeCode: true, type: true },
      },
    },
  });

  return NextResponse.json({ data: updated });
}

// DELETE /api/attendance/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  await prisma.attendanceRecord.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
