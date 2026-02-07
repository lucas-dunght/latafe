"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  Wallet,
  Clock,
  TrendingDown,
  Eye,
  CheckCircle,
} from "lucide-react";
import { formatCurrency, EMPLOYEE_TYPE_LABELS } from "@/lib/constants";
import { AnimatedCounter } from "@/components/visuals/animated-counter";

export interface PayrollRow {
  id: string;
  month: string;
  status: string;
  totalHours: number;
  normalPay: number;
  holidayPay: number;
  mealAllowance: number;
  totalPenalty: number;
  totalBonus: number;
  advancePaid: number;
  grossPay: number;
  netPay: number;
  confirmedBy: string | null;
  confirmedAt: string | null;
  employee: {
    id: string;
    name: string;
    employeeCode: string;
    type: string;
    status: string;
    salaryRate: number;
    salaryRatio: number;
  };
}

export interface PayrollSummary {
  totalEmployees: number;
  totalGrossPay: number;
  totalNetPay: number;
  totalMealAllowance: number;
  totalPenalties: number;
  totalBonuses: number;
  totalAdvances: number;
  totalHours: number;
}

interface PayrollTableProps {
  payrolls: PayrollRow[];
  summary: PayrollSummary | null;
  onView: (payroll: PayrollRow) => void;
  isBoss: boolean;
}

export function PayrollTable({
  payrolls,
  summary,
  onView,
  isBoss,
}: PayrollTableProps) {
  return (
    <div className="space-y-4">
      {/* Summary cards */}
      {summary && isBoss && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Nhân viên — hero card */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-gradient-to-br from-evergreen-700 via-evergreen-600 to-evergreen-800 text-white shadow-lg">
            <Users className="absolute -bottom-3 -right-3 h-20 w-20 text-white/10 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
            <p className="text-sm font-semibold mb-2 text-white/90">Nhân viên</p>
            <p className="text-3xl font-bold tracking-tight">
              <AnimatedCounter value={summary.totalEmployees} className="font-mono" />
            </p>
          </div>

          {/* Card 2: Tổng thực lĩnh */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-white border border-warm-200 shadow-card">
            <Wallet className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
            <p className="text-sm font-semibold mb-2 text-warm-600">Tổng thực lĩnh</p>
            <p className="text-2xl font-bold tracking-tight text-warm-900">
              <AnimatedCounter value={summary.totalNetPay} format="compact" className="font-mono" />
              <span className="text-sm font-medium ml-0.5 text-warm-500">đ</span>
            </p>
          </div>

          {/* Card 3: Tổng giờ công */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-white border border-warm-200 shadow-card">
            <Clock className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
            <p className="text-sm font-semibold mb-2 text-warm-600">Tổng giờ công</p>
            <p className="text-3xl font-bold tracking-tight text-warm-900">
              <AnimatedCounter value={Math.round(summary.totalHours * 10) / 10} format="hours" className="font-mono" />
              <span className="text-sm font-medium ml-0.5 text-warm-500">h</span>
            </p>
          </div>

          {/* Card 4: Tổng phạt */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-white border border-warm-200 shadow-card">
            <TrendingDown className="absolute -bottom-3 -right-3 h-20 w-20 text-red-100 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
            <p className="text-sm font-semibold mb-2 text-warm-600">Tổng phạt</p>
            <p className="text-3xl font-bold tracking-tight text-red-600">
              <AnimatedCounter value={summary.totalPenalties} format="currency" className="font-mono" />
              <span className="text-sm font-medium ml-0.5 text-red-400">đ</span>
            </p>
          </div>
        </div>
      )}

      {/* Payroll table */}
      <div className="overflow-x-auto rounded-2xl border border-warm-200 bg-white shadow-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã NV</TableHead>
              <TableHead>Tên</TableHead>
              {isBoss && <TableHead>Loại</TableHead>}
              <TableHead className="text-right">Giờ</TableHead>
              <TableHead className="text-right">Lương cơ bản</TableHead>
              {isBoss && (
                <TableHead className="text-right">Ăn ca</TableHead>
              )}
              <TableHead className="text-right">Phạt</TableHead>
              <TableHead className="text-right">Thưởng</TableHead>
              {isBoss && (
                <TableHead className="text-right">Tạm ứng</TableHead>
              )}
              <TableHead className="text-right">Thực lĩnh</TableHead>
              <TableHead className="text-center">TT</TableHead>
              <TableHead className="w-[60px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {payrolls.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isBoss ? 12 : 9}
                  className="text-center py-8 text-warm-500"
                >
                  Chưa tính lương tháng này
                </TableCell>
              </TableRow>
            ) : (
              payrolls.map((p) => (
                <TableRow key={p.id} className="cursor-pointer hover:bg-warm-50" onClick={() => onView(p)}>
                  <TableCell className="font-mono text-xs text-warm-400">
                    {p.employee.employeeCode}
                  </TableCell>
                  <TableCell className="font-medium">
                    {p.employee.name}
                  </TableCell>
                  {isBoss && (
                    <TableCell className="text-xs">
                      {EMPLOYEE_TYPE_LABELS[p.employee.type] || p.employee.type}
                    </TableCell>
                  )}
                  <TableCell className="text-right font-mono text-sm">
                    {p.totalHours.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatCurrency(p.normalPay + p.holidayPay)}đ
                  </TableCell>
                  {isBoss && (
                    <TableCell className="text-right font-mono text-sm">
                      {p.mealAllowance > 0
                        ? `${formatCurrency(p.mealAllowance)}đ`
                        : "—"}
                    </TableCell>
                  )}
                  <TableCell className="text-right font-mono text-sm">
                    {p.totalPenalty > 0 ? (
                      <span className="text-red-600">
                        -{formatCurrency(p.totalPenalty)}đ
                      </span>
                    ) : (
                      <span className="text-warm-400">0đ</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {p.totalBonus > 0 ? (
                      <span className="text-evergreen-600">
                        +{formatCurrency(p.totalBonus)}đ
                      </span>
                    ) : (
                      <span className="text-warm-400">0đ</span>
                    )}
                  </TableCell>
                  {isBoss && (
                    <TableCell className="text-right font-mono text-sm">
                      {p.advancePaid > 0 ? (
                        <span className="text-gold-600">
                          -{formatCurrency(p.advancePaid)}đ
                        </span>
                      ) : (
                        <span className="text-warm-400">0đ</span>
                      )}
                    </TableCell>
                  )}
                  <TableCell className="text-right font-mono text-sm font-semibold">
                    {formatCurrency(p.netPay)}đ
                  </TableCell>
                  <TableCell className="text-center">
                    {p.status === "CONFIRMED" ? (
                      <Badge className="bg-evergreen-100 text-evergreen-700 hover:bg-evergreen-100">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        OK
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-warm-500">
                        Nháp
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation();
                        onView(p);
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Totals row for Boss */}
      {isBoss && summary && payrolls.length > 0 && (
        <div className="rounded-lg border bg-warm-50 px-4 py-3">
          <div className="flex flex-wrap gap-6 text-sm">
            <div>
              <span className="text-warm-500">Tổng giờ:</span>{" "}
              <span className="font-mono font-medium">
                {summary.totalHours.toFixed(1)}h
              </span>
            </div>
            <div>
              <span className="text-warm-500">Tổng gross:</span>{" "}
              <span className="font-mono font-medium">
                {formatCurrency(summary.totalGrossPay)}đ
              </span>
            </div>
            <div>
              <span className="text-warm-500">Ăn ca:</span>{" "}
              <span className="font-mono font-medium">
                {formatCurrency(summary.totalMealAllowance)}đ
              </span>
            </div>
            <div>
              <span className="text-warm-500">Phạt:</span>{" "}
              <span className="font-mono font-medium text-red-600">
                -{formatCurrency(summary.totalPenalties)}đ
              </span>
            </div>
            <div>
              <span className="text-warm-500">Tạm ứng:</span>{" "}
              <span className="font-mono font-medium text-gold-600">
                -{formatCurrency(summary.totalAdvances)}đ
              </span>
            </div>
            <div>
              <span className="text-warm-500">Thực lĩnh:</span>{" "}
              <span className="font-mono font-bold text-evergreen-700">
                {formatCurrency(summary.totalNetPay)}đ
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
