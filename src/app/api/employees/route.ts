import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// GET /api/employees — List employees with search, filter, pagination
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const search = searchParams.get("search") || "";
  const type = searchParams.get("type") || "";
  const status = searchParams.get("status") || "";

  const where: Record<string, unknown> = { isActive: true };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { employeeCode: { contains: search, mode: "insensitive" } },
      { phone: { contains: search } },
    ];
  }

  if (type) {
    where.type = type;
  }

  if (status) {
    where.status = status;
  }

  const [employees, total] = await Promise.all([
    prisma.employee.findMany({
      where,
      orderBy: { employeeCode: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.employee.count({ where }),
  ]);

  return NextResponse.json({ data: employees, total });
}

// POST /api/employees — Create new employee + User account
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  // Validate required fields
  const { name, phone, type, status: empStatus, salaryRate, joinDate } = body;
  if (!name || !phone || !type || !empStatus || !salaryRate || !joinDate) {
    return NextResponse.json(
      { error: "Thiếu thông tin bắt buộc" },
      { status: 400 }
    );
  }

  // Generate employee code
  const lastEmployee = await prisma.employee.findFirst({
    orderBy: { employeeCode: "desc" },
  });
  const nextNumber = lastEmployee
    ? parseInt(lastEmployee.employeeCode.replace("NV", "")) + 1
    : 1;
  const employeeCode = `NV${String(nextNumber).padStart(2, "0")}`;

  // Create employee + user in transaction
  const result = await prisma.$transaction(async (tx) => {
    const employee = await tx.employee.create({
      data: {
        employeeCode,
        name,
        phone,
        email: body.email || null,
        type,
        status: empStatus,
        salaryRate: parseInt(salaryRate),
        salaryRatio: parseFloat(body.salaryRatio || "1.0"),
        mealAllowance: body.mealAllowance || false,
        joinDate: new Date(joinDate),
        zaloId: body.zaloId || null,
      },
    });

    // Auto-create user account
    const emailForUser =
      body.email || `${employeeCode.toLowerCase()}@latafe.com`;
    const hashedPassword = await bcrypt.hash("nhanvien123", 10);

    await tx.user.create({
      data: {
        email: emailForUser,
        password: hashedPassword,
        name,
        role: type === "MANAGER" ? "BOSS" : "EMPLOYEE",
        employeeId: employee.id,
      },
    });

    return employee;
  });

  return NextResponse.json({ data: result }, { status: 201 });
}
