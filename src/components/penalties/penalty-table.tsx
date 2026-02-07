"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Pencil, AlertTriangle, MessageSquare, Banknote } from "lucide-react";
import { formatCurrency } from "@/lib/constants";
import { AnimatedCounter } from "@/components/visuals/animated-counter";
import { ComparisonBar } from "@/components/visuals/comparison-bar";

interface PenaltyRecord {
  id: string;
  employeeId: string;
  lateCount: number;
  lateMinutes: number;
  penaltyAmount: number;
  notificationType: string;
  employee: { id: string; name: string; employeeCode: string };
  attendance: {
    id: string;
    date: string;
    clockIn: string;
    assignedShift: string;
    lateMinutes: number;
  } | null;
}

interface PenaltySummary {
  totalLate: number;
  totalReminders: number;
  totalPenalized: number;
  totalAmount: number;
  byEmployee: {
    employeeId: string;
    name: string;
    lateCount: number;
    totalPenalty: number;
    status: string;
  }[];
}

interface PenaltyTableProps {
  penalties: PenaltyRecord[];
  summary: PenaltySummary | null;
  onEdit: (penalty: PenaltyRecord) => void;
  isBoss: boolean;
}

const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Sáng",
  AFTERNOON: "Chiều",
  EVENING: "Tối",
};

export function PenaltyTable({
  penalties,
  summary,
  onEdit,
  isBoss,
}: PenaltyTableProps) {
  return (
    <div className="space-y-4">
      {/* Summary cards */}
      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Hero: Tổng đi muộn */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-gradient-to-br from-gold-600 via-gold-500 to-gold-700 text-white shadow-lg">
            <AlertTriangle className="absolute -bottom-3 -right-3 h-20 w-20 text-white/10 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
            <p className="text-sm font-semibold mb-2 text-white/90">Tổng đi muộn</p>
            <p className="text-3xl font-bold tracking-tight">
              <AnimatedCounter value={summary.totalLate} className="font-mono" />
              <span className="text-sm font-medium ml-1 text-white/70">lần</span>
            </p>
          </div>

          {/* Nhắc nhở */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-white border border-warm-200 shadow-card">
            <MessageSquare className="absolute -bottom-3 -right-3 h-20 w-20 text-evergreen-100 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
            <p className="text-sm font-semibold mb-2 text-warm-600">Nhắc nhở</p>
            <p className="text-3xl font-bold tracking-tight text-warm-900">
              <AnimatedCounter value={summary.totalReminders} className="font-mono" />
            </p>
          </div>

          {/* Bị phạt */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-white border border-warm-200 shadow-card">
            <Banknote className="absolute -bottom-3 -right-3 h-20 w-20 text-red-100 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
            <p className="text-sm font-semibold mb-2 text-warm-600">Bị phạt</p>
            <p className="text-3xl font-bold tracking-tight text-red-600">
              <AnimatedCounter value={summary.totalPenalized} className="font-mono" />
            </p>
          </div>

          {/* Tổng tiền phạt */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-white border border-warm-200 shadow-card">
            <Banknote className="absolute -bottom-3 -right-3 h-20 w-20 text-gold-100 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
            <p className="text-sm font-semibold mb-2 text-warm-600">Tổng tiền phạt</p>
            <p className="text-2xl font-bold tracking-tight text-warm-900">
              <AnimatedCounter value={summary.totalAmount} format="currency" className="font-mono" />
              <span className="text-sm font-medium ml-0.5 text-warm-500">đ</span>
            </p>
          </div>
        </div>
      )}

      {/* Penalty records table */}
      <div className="overflow-x-auto rounded-2xl border border-warm-200 bg-white shadow-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã NV</TableHead>
              <TableHead>Tên</TableHead>
              <TableHead>Ngày</TableHead>
              <TableHead>Ca</TableHead>
              <TableHead className="text-right">Muộn</TableHead>
              <TableHead className="text-center">Lần</TableHead>
              <TableHead className="text-right">Phạt</TableHead>
              {isBoss && <TableHead className="w-[60px]" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {penalties.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isBoss ? 8 : 7}
                  className="text-center py-8 text-warm-500"
                >
                  Không có vi phạm
                </TableCell>
              </TableRow>
            ) : (
              penalties.map((p) => {
                const date = p.attendance?.date
                  ? new Date(p.attendance.date)
                  : null;
                const dateStr = date
                  ? `${date.getDate().toString().padStart(2, "0")}/${(date.getMonth() + 1).toString().padStart(2, "0")}`
                  : "—";

                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs text-warm-400">
                      {p.employee.employeeCode}
                    </TableCell>
                    <TableCell className="font-medium">
                      {p.employee.name}
                    </TableCell>
                    <TableCell>{dateStr}</TableCell>
                    <TableCell>
                      {p.attendance
                        ? SHIFT_LABELS[p.attendance.assignedShift] || "—"
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {p.lateMinutes} phút
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={
                          p.lateCount >= 3
                            ? "bg-red-50 text-red-700"
                            : p.lateCount === 2
                              ? "bg-gold-50 text-gold-700"
                              : "bg-warm-50"
                        }
                      >
                        {p.lateCount}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {p.penaltyAmount > 0 ? (
                        <span className="text-red-600">
                          {formatCurrency(p.penaltyAmount)}đ
                        </span>
                      ) : (
                        <span className="text-warm-400">0đ</span>
                      )}
                    </TableCell>
                    {isBoss && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onEdit(p)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Summary by employee */}
      {summary && summary.byEmployee.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-warm-700">
              Tóm tắt theo NV
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Visual distribution bar */}
            <ComparisonBar
              segments={summary.byEmployee.map((e) => ({
                label: e.name,
                value: e.totalPenalty,
                color: e.status === "critical" ? "#C53030" : e.status === "warning" ? "#D97706" : "#3D6B4F",
              }))}
              height="md"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-warm-500">
                    <th className="pb-2 pr-4">Tên</th>
                    <th className="pb-2 pr-4 text-right">Số lần</th>
                    <th className="pb-2 pr-4 text-right">Tổng phạt</th>
                    <th className="pb-2 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byEmployee.map((e) => (
                    <tr
                      key={e.employeeId}
                      className="border-b last:border-0"
                    >
                      <td className="py-2 pr-4 font-medium">{e.name}</td>
                      <td className="py-2 pr-4 text-right">
                        {e.lateCount} lần
                      </td>
                      <td className="py-2 pr-4 text-right font-mono">
                        {formatCurrency(e.totalPenalty)}đ
                      </td>
                      <td className="py-2 text-center">
                        {e.status === "critical" ? (
                          <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
                            Nghiêm trọng
                          </Badge>
                        ) : e.status === "warning" ? (
                          <Badge className="bg-gold-100 text-gold-700 hover:bg-gold-100">
                            Theo dõi
                          </Badge>
                        ) : (
                          <Badge className="bg-evergreen-100 text-evergreen-700 hover:bg-evergreen-100">
                            Bình thường
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
