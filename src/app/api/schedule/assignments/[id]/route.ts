import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// PUT /api/schedule/assignments/[id] — Update assignment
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

  const assignment = await prisma.scheduleAssignment.findUnique({
    where: { id },
    include: { schedule: true },
  });

  if (!assignment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (assignment.schedule.status === "LOCKED") {
    return NextResponse.json(
      { error: "Lịch đã khóa, không thể sửa" },
      { status: 400 }
    );
  }

  const updated = await prisma.scheduleAssignment.update({
    where: { id },
    data: {
      shift: body.shift ?? undefined,
      status: body.status ?? undefined,
      notes: body.notes ?? undefined,
      isPeakExtra: body.isPeakExtra ?? undefined,
      peakStartTime: body.peakStartTime ?? undefined,
      peakEndTime: body.peakEndTime ?? undefined,
    },
    include: {
      employee: {
        select: { id: true, name: true, type: true, employeeCode: true },
      },
    },
  });

  return NextResponse.json({ data: updated });
}

// DELETE /api/schedule/assignments/[id] — Remove assignment
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const assignment = await prisma.scheduleAssignment.findUnique({
    where: { id },
    include: { schedule: true },
  });

  if (!assignment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (assignment.schedule.status === "LOCKED") {
    return NextResponse.json(
      { error: "Lịch đã khóa, không thể sửa" },
      { status: 400 }
    );
  }

  await prisma.scheduleAssignment.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
