import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildPayrollReport } from "@/lib/export-utils";

// GET /api/payroll/export
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "BOSS") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const month = searchParams.get("month");
  if (!month) {
    return NextResponse.json({ error: "month is required" }, { status: 400 });
  }

  const monthDate = new Date(month);
  const startOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);

  const payrolls = await prisma.payroll.findMany({
    where: { month: startOfMonth },
    include: {
      employee: {
        select: { employeeCode: true, name: true, type: true },
      },
    },
    orderBy: { employee: { employeeCode: "asc" } },
  });

  const TYPE_LABELS: Record<string, string> = {
    FULL_TIME: "FT",
    PART_TIME: "PT",
    MANAGER: "QL",
  };

  const rows = payrolls.map((p) => ({
    employeeCode: p.employee.employeeCode,
    name: p.employee.name,
    type: TYPE_LABELS[p.employee.type] || p.employee.type,
    totalHours: p.totalHours,
    normalPay: p.normalPay,
    holidayPay: p.holidayPay,
    mealAllowance: p.mealAllowance,
    latePenalty: -p.totalPenalty,
    otherPenalty: 0,
    totalBonus: p.totalBonus,
    advancePaid: -p.advancePaid,
    netPay: p.netPay,
  }));

  const totals = {
    employeeCode: "TỔNG",
    name: "",
    type: "",
    totalHours: payrolls.reduce((s, p) => s + p.totalHours, 0),
    normalPay: payrolls.reduce((s, p) => s + p.normalPay, 0),
    holidayPay: payrolls.reduce((s, p) => s + p.holidayPay, 0),
    mealAllowance: payrolls.reduce((s, p) => s + p.mealAllowance, 0),
    latePenalty: -payrolls.reduce((s, p) => s + p.totalPenalty, 0),
    otherPenalty: 0,
    totalBonus: payrolls.reduce((s, p) => s + p.totalBonus, 0),
    advancePaid: -payrolls.reduce((s, p) => s + p.advancePaid, 0),
    netPay: payrolls.reduce((s, p) => s + p.netPay, 0),
  };

  const buf = buildPayrollReport(rows, totals);
  const m = monthDate.getMonth() + 1;
  const y = monthDate.getFullYear();
  const filename = `BangLuong_${String(m).padStart(2, "0")}_${y}.xlsx`;

  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
