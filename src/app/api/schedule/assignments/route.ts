import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/schedule/assignments — Add employee to a slot
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    scheduleId,
    employeeId,
    dayOfWeek,
    shift,
    isPeakExtra,
    peakStartTime,
    peakEndTime,
    notes,
  } = body;

  if (!scheduleId || !employeeId || !dayOfWeek || !shift) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  // Check schedule exists and is editable
  const schedule = await prisma.weeklySchedule.findUnique({
    where: { id: scheduleId },
  });

  if (!schedule) {
    return NextResponse.json(
      { error: "Schedule not found" },
      { status: 404 }
    );
  }

  if (schedule.status === "LOCKED") {
    return NextResponse.json(
      { error: "Lịch đã khóa, không thể sửa" },
      { status: 400 }
    );
  }

  // Check for duplicate
  const existing = await prisma.scheduleAssignment.findFirst({
    where: { scheduleId, employeeId, dayOfWeek, shift },
  });

  if (existing) {
    return NextResponse.json(
      { error: "NV đã có trong ca này" },
      { status: 400 }
    );
  }

  const assignment = await prisma.scheduleAssignment.create({
    data: {
      scheduleId,
      employeeId,
      dayOfWeek,
      shift,
      isPeakExtra: isPeakExtra || false,
      peakStartTime: peakStartTime || null,
      peakEndTime: peakEndTime || null,
      notes: notes || null,
      status: "ASSIGNED",
    },
    include: {
      employee: {
        select: { id: true, name: true, type: true, employeeCode: true },
      },
    },
  });

  return NextResponse.json({ data: assignment }, { status: 201 });
}
