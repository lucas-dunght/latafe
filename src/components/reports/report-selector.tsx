"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Clock,
  Wallet,
  AlertTriangle,
  CalendarDays,
  Download,
  Loader2,
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "sonner";

const REPORT_TYPES = [
  {
    value: "attendance",
    label: "Chấm công",
    description: "Tổng hợp & chi tiết chấm công tháng",
    icon: Clock,
    gradient: "from-evergreen-700 via-evergreen-600 to-evergreen-800",
    iconBg: "bg-white/20",
    needsMonth: true,
  },
  {
    value: "payroll",
    label: "Bảng lương",
    description: "Bảng lương tổng hợp với các khoản công/trừ",
    icon: Wallet,
    gradient: "from-evergreen-800 via-evergreen-700 to-evergreen-900",
    iconBg: "bg-white/20",
    needsMonth: true,
  },
  {
    value: "penalty",
    label: "Vi phạm & Phạt",
    description: "Chi tiết đi muộn, phạt, quỹ phạt",
    icon: AlertTriangle,
    gradient: "from-gold-500 via-gold-600 to-gold-700",
    iconBg: "bg-white/20",
    needsMonth: true,
  },
  {
    value: "schedule",
    label: "Lịch làm việc",
    description: "Bảng phân ca tuần",
    icon: CalendarDays,
    gradient: "from-evergreen-600 via-evergreen-500 to-evergreen-700",
    iconBg: "bg-white/20",
    needsMonth: false,
  },
];

export function ReportSelector() {
  const now = new Date();
  const defaultMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  ).toISOString();

  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [month, setMonth] = useState(defaultMonth);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff);
    mon.setHours(0, 0, 0, 0);
    return mon.toISOString();
  });
  const [exporting, setExporting] = useState(false);

  // Generate month options
  const months: { value: string; label: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      value: d.toISOString(),
      label: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`,
    });
  }

  // Generate week options
  const weeks: { value: string; label: string }[] = [];
  for (let i = -1; i < 8; i++) {
    const d = new Date();
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const mon = new Date(
      d.getFullYear(),
      d.getMonth(),
      d.getDate() + diff - i * 7
    );
    mon.setHours(0, 0, 0, 0);
    const end = new Date(mon);
    end.setDate(end.getDate() + 6);
    weeks.push({
      value: mon.toISOString(),
      label: `${mon.getDate()}/${mon.getMonth() + 1} - ${end.getDate()}/${end.getMonth() + 1}`,
    });
  }

  const handleExport = async () => {
    if (!selectedType) {
      toast.error("Chọn loại báo cáo");
      return;
    }

    const reportType = REPORT_TYPES.find((r) => r.value === selectedType);
    setExporting(true);

    try {
      let url = `/api/reports/export?type=${selectedType}`;
      if (reportType?.needsMonth) {
        url += `&month=${month}`;
      } else {
        url += `&weekStart=${weekStart}`;
      }

      const res = await fetch(url);
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Lỗi xuất báo cáo");
        setExporting(false);
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="?(.+?)"?$/);
      const filename = match ? match[1] : "BaoCao.xlsx";

      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      toast.success("Đã tải báo cáo");
    } catch {
      toast.error("Lỗi kết nối");
    }
    setExporting(false);
  };

  const currentReport = REPORT_TYPES.find((r) => r.value === selectedType);

  return (
    <div className="space-y-6">
      {/* Report type cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {REPORT_TYPES.map((report, i) => {
          const selected = selectedType === report.value;
          return (
            <div
              key={report.value}
              className={`group relative cursor-pointer overflow-hidden rounded-2xl bg-gradient-to-br ${report.gradient} p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-elevated active:scale-[0.98] animate-fade-in stagger-${i + 1} ${
                selected ? "ring-2 ring-white/60 shadow-elevated" : "shadow-card"
              }`}
              onClick={() => setSelectedType(report.value)}
            >
              {/* Watermark icon */}
              <report.icon className="absolute -bottom-4 -right-4 h-28 w-28 text-white/10 rotate-12 transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110" />

              {/* Icon badge */}
              <div className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl ${report.iconBg} mb-4`}>
                <report.icon className="h-6 w-6 text-white" />
              </div>

              {/* Text */}
              <h3 className="text-base font-bold text-white mb-1">
                {report.label}
              </h3>
              <p className="text-xs text-white/70 leading-relaxed">
                {report.description}
              </p>

              {/* Selected indicator */}
              {selected && (
                <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-white flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-evergreen-700" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Export configuration */}
      {selectedType && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Xuất {currentReport?.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
              {currentReport?.needsMonth ? (
                <div className="space-y-1">
                  <label className="text-xs text-warm-600">Tháng</label>
                  <Select value={month} onValueChange={setMonth}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {months.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs text-warm-600">Tuần</label>
                  <Select value={weekStart} onValueChange={setWeekStart}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {weeks.map((w) => (
                        <SelectItem key={w.value} value={w.value}>
                          {w.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Button
                onClick={handleExport}
                disabled={exporting}
                className="min-w-[140px]"
              >
                {exporting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Tải Excel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
