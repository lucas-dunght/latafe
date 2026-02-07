"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardList, CheckCircle2, AlertTriangle, XCircle, Star } from "lucide-react";
import { AnimatedCounter } from "@/components/visuals/animated-counter";
import { GradientProgress } from "@/components/visuals/gradient-progress";
import { ComparisonBar } from "@/components/visuals/comparison-bar";

interface SummaryData {
  totalRecords: number;
  onTime: number;
  late: number;
  absent: number;
}

interface EmployeeSummary {
  employeeId: string;
  employeeCode: string;
  name: string;
  totalShifts: number;
  totalHours: number;
  lateCount: number;
  absentCount: number;
  earlyBirdCount: number;
}

interface AttendanceSummaryProps {
  summary: SummaryData | null;
  byEmployee?: EmployeeSummary[];
  loading?: boolean;
}

export function AttendanceSummary({
  summary,
  byEmployee,
  loading,
}: AttendanceSummaryProps) {
  if (loading || !summary) return null;

  const cards = [
    {
      label: "Tổng records",
      value: summary.totalRecords,
      pct: "",
      icon: ClipboardList,
      color: "text-warm-700",
      bg: "bg-warm-50",
    },
    {
      label: "Đúng giờ",
      value: summary.onTime,
      pct:
        summary.totalRecords > 0
          ? `${((summary.onTime / summary.totalRecords) * 100).toFixed(1)}%`
          : "",
      icon: CheckCircle2,
      color: "text-evergreen-700",
      bg: "bg-evergreen-50",
    },
    {
      label: "Đi muộn",
      value: summary.late,
      pct:
        summary.totalRecords > 0
          ? `${((summary.late / summary.totalRecords) * 100).toFixed(1)}%`
          : "",
      icon: AlertTriangle,
      color: "text-gold-700",
      bg: "bg-gold-50",
    },
    {
      label: "Vắng mặt",
      value: summary.absent,
      pct:
        summary.totalRecords > 0
          ? `${((summary.absent / summary.totalRecords) * 100).toFixed(1)}%`
          : "",
      icon: XCircle,
      color: "text-red-700",
      bg: "bg-red-50",
    },
  ];

  const onTimeRate = summary.totalRecords > 0
    ? Math.round((summary.onTime / summary.totalRecords) * 100)
    : 0;

  const segments = [
    { label: "Đúng giờ", value: summary.onTime, color: "#3D6B4F" },
    { label: "Đi muộn", value: summary.late, color: "#D97706" },
    { label: "Vắng mặt", value: summary.absent, color: "#C53030" },
  ];

  const heroCard = cards[0]; // Tổng records
  const restCards = cards.slice(1);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Hero card */}
        <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-gradient-to-br from-evergreen-700 via-evergreen-600 to-evergreen-800 text-white shadow-lg">
          <heroCard.icon className="absolute -bottom-3 -right-3 h-20 w-20 text-white/10 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
          <p className="text-sm font-semibold mb-2 text-white/90">{heroCard.label}</p>
          <p className="text-3xl font-bold tracking-tight">
            <AnimatedCounter value={heroCard.value} className="font-mono" />
          </p>
        </div>

        {/* Other cards with watermark */}
        {restCards.map((c) => {
          const watermarkColor = c.color === "text-evergreen-700" ? "text-evergreen-100"
            : c.color === "text-gold-700" ? "text-gold-100"
            : "text-red-100";
          return (
            <div key={c.label} className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] bg-white border border-warm-200 shadow-card">
              <c.icon className={`absolute -bottom-3 -right-3 h-20 w-20 ${watermarkColor} transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6`} />
              <p className="text-sm font-semibold mb-2 text-warm-600">{c.label}</p>
              <p className="text-3xl font-bold tracking-tight text-warm-900">
                <AnimatedCounter value={c.value} className="font-mono" />
                {c.pct && (
                  <span className="text-sm font-medium ml-1.5 text-warm-400">{c.pct}</span>
                )}
              </p>
            </div>
          );
        })}
      </div>

      {/* Visual: On-time rate + distribution bar */}
      {summary.totalRecords > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-warm-500 mb-2">Tỉ lệ đúng giờ</p>
              <GradientProgress value={onTimeRate} max={100} showLabel height="md" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-warm-500 mb-2">Phân bố chấm công</p>
              <ComparisonBar segments={segments} height="md" />
            </CardContent>
          </Card>
        </div>
      )}

      {byEmployee && byEmployee.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-warm-700">
              Tổng kết theo nhân viên
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-warm-500">
                    <th className="pb-2 pr-4">Mã NV</th>
                    <th className="pb-2 pr-4">Tên</th>
                    <th className="pb-2 pr-4 text-right">Buổi</th>
                    <th className="pb-2 pr-4 text-right">Giờ TT</th>
                    <th className="pb-2 pr-4 text-right">Đi muộn</th>
                    <th className="pb-2 pr-4 text-right">Vắng</th>
                    <th className="pb-2 text-right">Gương mẫu</th>
                  </tr>
                </thead>
                <tbody>
                  {byEmployee.map((e) => (
                    <tr key={e.employeeId} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs text-warm-400">
                        {e.employeeCode}
                      </td>
                      <td className="py-2 pr-4 font-medium">{e.name}</td>
                      <td className="py-2 pr-4 text-right">{e.totalShifts}</td>
                      <td className="py-2 pr-4 text-right">
                        {e.totalHours.toFixed(1)}h
                      </td>
                      <td className="py-2 pr-4 text-right">
                        {e.lateCount > 0 ? (
                          <span className="text-gold-600">
                            {e.lateCount} lần
                          </span>
                        ) : (
                          <span className="text-warm-300">0</span>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-right">
                        {e.absentCount > 0 ? (
                          <span className="text-red-600">{e.absentCount}</span>
                        ) : (
                          <span className="text-warm-300">0</span>
                        )}
                      </td>
                      <td className="py-2 text-right">
                        {e.earlyBirdCount > 0 ? (
                          <span className="text-evergreen-600">
                            {e.earlyBirdCount} <Star className="inline h-3.5 w-3.5 fill-evergreen-400 text-evergreen-400" />
                          </span>
                        ) : (
                          <span className="text-warm-300">0</span>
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
