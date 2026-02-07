import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/employees/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const employee = await prisma.employee.findUnique({ where: { id } });

  if (!employee) {
    return NextResponse.json(
      { error: "Không tìm thấy nhân viên" },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: employee });
}

// PUT /api/employees/[id]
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

  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) {
    return NextResponse.json(
      { error: "Không tìm thấy nhân viên" },
      { status: 404 }
    );
  }

  const updated = await prisma.employee.update({
    where: { id },
    data: {
      name: body.name,
      phone: body.phone,
      email: body.email || null,
      type: body.type,
      status: body.status,
      salaryRate: parseInt(body.salaryRate),
      salaryRatio: parseFloat(body.salaryRatio || "1.0"),
      mealAllowance: body.mealAllowance || false,
      joinDate: new Date(body.joinDate),
      zaloId: body.zaloId || null,
    },
  });

  return NextResponse.json({ data: updated });
}

// DELETE /api/employees/[id] — Soft delete
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const employee = await prisma.employee.findUnique({ where: { id } });

  if (!employee) {
    return NextResponse.json(
      { error: "Không tìm thấy nhân viên" },
      { status: 404 }
    );
  }

  await prisma.employee.update({
    where: { id },
    data: { isActive: false, status: "INACTIVE" },
  });

  return NextResponse.json({ success: true });
}
