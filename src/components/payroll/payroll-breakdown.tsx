"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/constants";
import { WaterfallChart } from "@/components/visuals/waterfall-chart";
import { PayrollDonut } from "@/components/visuals/payroll-donut";

interface DailyDetail {
  date: string;
  shift: string;
  clockIn: string;
  clockOut: string;
  scheduledHours: number;
  actualHours: number;
  isLate: boolean;
  lateMinutes: number;
  isHoliday: boolean;
  holidayName?: string;
  holidayMultiplier?: number;
  isEarlyBird: boolean;
  isFullTimeDay: boolean;
  pay: number;
}

interface LatePenaltyDetail {
  date: string;
  shift: string;
  lateMinutes: number;
  lateCount: number;
  amount: number;
}

interface AdjustmentDetail {
  id: string;
  description: string;
  amount: number;
  createdBy: string;
  createdAt: string;
}

export interface PayrollBreakdownData {
  dailyDetails: DailyDetail[];
  totalWorkingDays: number;
  totalHours: number;
  holidayHours: number;
  normalPay: number;
  holidayPay: number;
  grossBasePay: number;
  mealAllowanceDays: number;
  mealAllowanceRate: number;
  totalMealAllowance: number;
  latePenalties: LatePenaltyDetail[];
  totalLatePenalty: number;
  otherPenalties: AdjustmentDetail[];
  totalOtherPenalty: number;
  bonuses: AdjustmentDetail[];
  totalBonus: number;
  advances: AdjustmentDetail[];
  totalAdvance: number;
  grossPay: number;
  totalDeductions: number;
  netPay: number;
}

const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Sáng",
  AFTERNOON: "Chiều",
  EVENING: "Tối",
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
}

export function PayrollBreakdown({
  breakdown,
  isBoss,
}: {
  breakdown: PayrollBreakdownData;
  isBoss: boolean;
}) {
  return (
    <div className="space-y-4">
      {/* Daily details table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Chi tiết theo ngày ({breakdown.totalWorkingDays} ngày,{" "}
            {breakdown.totalHours.toFixed(1)}h)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Ngày</TableHead>
                  <TableHead className="text-xs">Ca</TableHead>
                  <TableHead className="text-xs">Vào</TableHead>
                  <TableHead className="text-xs">Ra</TableHead>
                  <TableHead className="text-xs text-right">Giờ</TableHead>
                  <TableHead className="text-xs text-right">Lương</TableHead>
                  <TableHead className="text-xs text-center">Ghi chú</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {breakdown.dailyDetails.map((d, i) => (
                  <TableRow key={i} className="text-xs">
                    <TableCell className="py-1.5">
                      {formatDate(d.date)}
                    </TableCell>
                    <TableCell className="py-1.5">
                      {SHIFT_LABELS[d.shift] || d.shift}
                    </TableCell>
                    <TableCell className="py-1.5 font-mono">
                      {d.clockIn}
                    </TableCell>
                    <TableCell className="py-1.5 font-mono">
                      {d.clockOut}
                    </TableCell>
                    <TableCell className="py-1.5 text-right font-mono">
                      {d.actualHours.toFixed(1)}
                    </TableCell>
                    <TableCell className="py-1.5 text-right font-mono">
                      {formatCurrency(d.pay)}đ
                    </TableCell>
                    <TableCell className="py-1.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {d.isLate && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1 py-0 bg-red-50 text-red-600"
                          >
                            Muộn {d.lateMinutes}p
                          </Badge>
                        )}
                        {d.isHoliday && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1 py-0 bg-evergreen-50 text-evergreen-700"
                          >
                            Lễ x{d.holidayMultiplier}
                          </Badge>
                        )}
                        {d.isEarlyBird && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1 py-0 bg-evergreen-50 text-evergreen-600"
                          >
                            GM
                          </Badge>
                        )}
                        {d.isFullTimeDay && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1 py-0 bg-evergreen-50 text-evergreen-700"
                          >
                            ≥8h
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Visual: Waterfall + Donut */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Cấu trúc lương</CardTitle>
          </CardHeader>
          <CardContent>
            <WaterfallChart
              steps={[
                { label: "Lương CB", amount: breakdown.normalPay, type: "start" },
                ...(breakdown.holidayPay > 0
                  ? [{ label: "Lễ", amount: breakdown.holidayPay, type: "add" as const }]
                  : []),
                ...(breakdown.totalMealAllowance > 0
                  ? [{ label: "Ăn ca", amount: breakdown.totalMealAllowance, type: "add" as const }]
                  : []),
                ...(breakdown.totalBonus > 0
                  ? [{ label: "Thưởng", amount: breakdown.totalBonus, type: "add" as const }]
                  : []),
                ...(breakdown.totalDeductions > 0
                  ? [{ label: "Khấu trừ", amount: -breakdown.totalDeductions, type: "sub" as const }]
                  : []),
                { label: "Thực lĩnh", amount: breakdown.netPay, type: "total" },
              ]}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Phân bổ thu nhập</CardTitle>
          </CardHeader>
          <CardContent>
            <PayrollDonut
              slices={[
                { label: "Lương cơ bản", amount: breakdown.normalPay, type: "income" },
                ...(breakdown.holidayPay > 0
                  ? [{ label: "Phụ cấp lễ", amount: breakdown.holidayPay, type: "income" as const }]
                  : []),
                ...(breakdown.totalMealAllowance > 0
                  ? [{ label: "Ăn ca", amount: breakdown.totalMealAllowance, type: "income" as const }]
                  : []),
                ...(breakdown.totalBonus > 0
                  ? [{ label: "Thưởng", amount: breakdown.totalBonus, type: "income" as const }]
                  : []),
                ...(breakdown.totalDeductions > 0
                  ? [{ label: "Khấu trừ", amount: breakdown.totalDeductions, type: "deduction" as const }]
                  : []),
              ]}
              netPay={breakdown.netPay}
            />
          </CardContent>
        </Card>
      </div>

      {/* Pay summary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Tóm tắt lương
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {/* Earnings */}
          <div className="flex justify-between">
            <span className="text-warm-500">
              Lương cơ bản ({breakdown.totalHours.toFixed(1)}h)
            </span>
            <span className="font-mono">
              {formatCurrency(breakdown.normalPay)}đ
            </span>
          </div>
          {breakdown.holidayPay > 0 && (
            <div className="flex justify-between">
              <span className="text-warm-500">
                Phụ cấp lễ ({breakdown.holidayHours.toFixed(1)}h)
              </span>
              <span className="font-mono text-evergreen-700">
                +{formatCurrency(breakdown.holidayPay)}đ
              </span>
            </div>
          )}
          {breakdown.totalMealAllowance > 0 && (
            <div className="flex justify-between">
              <span className="text-warm-500">
                Ăn ca ({breakdown.mealAllowanceDays} ngày ×{" "}
                {formatCurrency(breakdown.mealAllowanceRate)}đ)
              </span>
              <span className="font-mono text-evergreen-700">
                +{formatCurrency(breakdown.totalMealAllowance)}đ
              </span>
            </div>
          )}

          {/* Bonuses */}
          {breakdown.bonuses.length > 0 && (
            <>
              <Separator className="my-1" />
              {breakdown.bonuses.map((b) => (
                <div key={b.id} className="flex justify-between">
                  <span className="text-warm-500">
                    Thưởng: {b.description}
                  </span>
                  <span className="font-mono text-evergreen-600">
                    +{formatCurrency(b.amount)}đ
                  </span>
                </div>
              ))}
            </>
          )}

          <Separator className="my-1" />

          {/* Gross */}
          <div className="flex justify-between font-medium">
            <span>Tổng thu nhập</span>
            <span className="font-mono">
              {formatCurrency(breakdown.grossPay)}đ
            </span>
          </div>

          <Separator className="my-1" />

          {/* Deductions */}
          {breakdown.latePenalties.length > 0 && (
            <>
              {breakdown.latePenalties.map((lp, i) => (
                <div key={i} className="flex justify-between">
                  <span className="text-warm-500">
                    Phạt muộn lần {lp.lateCount} ({formatDate(lp.date)},{" "}
                    {lp.lateMinutes}p)
                  </span>
                  <span className="font-mono text-red-600">
                    {lp.amount > 0 ? `-${formatCurrency(lp.amount)}đ` : "0đ (nhắc nhở)"}
                  </span>
                </div>
              ))}
            </>
          )}

          {breakdown.otherPenalties.length > 0 &&
            breakdown.otherPenalties.map((op) => (
              <div key={op.id} className="flex justify-between">
                <span className="text-warm-500">
                  Phạt khác: {op.description}
                </span>
                <span className="font-mono text-red-600">
                  -{formatCurrency(op.amount)}đ
                </span>
              </div>
            ))}

          {breakdown.advances.length > 0 &&
            breakdown.advances.map((a) => (
              <div key={a.id} className="flex justify-between">
                <span className="text-warm-500">
                  Tạm ứng: {a.description}
                </span>
                <span className="font-mono text-gold-600">
                  -{formatCurrency(a.amount)}đ
                </span>
              </div>
            ))}

          {breakdown.totalDeductions > 0 && (
            <>
              <Separator className="my-1" />
              <div className="flex justify-between font-medium text-red-600">
                <span>Tổng khấu trừ</span>
                <span className="font-mono">
                  -{formatCurrency(breakdown.totalDeductions)}đ
                </span>
              </div>
            </>
          )}

          <Separator className="my-2" />

          {/* Net */}
          <div className="flex justify-between text-base font-bold">
            <span>THỰC LĨNH</span>
            <span className="font-mono text-evergreen-700">
              {formatCurrency(breakdown.netPay)}đ
            </span>
          </div>

          {!isBoss && (
            <p className="text-xs text-warm-400 mt-2">
              Liên hệ quản lý nếu có thắc mắc về bảng lương.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
