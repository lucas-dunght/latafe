"use client";

import Link from "next/link";
import {
  Upload,
  Calculator,
  CalendarDays,
  FileSpreadsheet,
} from "lucide-react";

export function QuickActions({ isBoss }: { isBoss: boolean }) {
  if (!isBoss) return null;

  const actions = [
    { label: "Import chấm công", href: "/attendance", icon: Upload, gradient: "from-evergreen-600 to-evergreen-700" },
    { label: "Tính lương tháng", href: "/payroll", icon: Calculator, gradient: "from-evergreen-700 to-evergreen-800" },
    { label: "Xếp lịch tuần", href: "/schedule", icon: CalendarDays, gradient: "from-evergreen-500 to-evergreen-700" },
    { label: "Xuất báo cáo", href: "/reports", icon: FileSpreadsheet, gradient: "from-evergreen-800 to-evergreen-900" },
  ];

  return (
    <div className="rounded-2xl border border-warm-200 bg-white p-6 shadow-soft">
      <span className="overline mb-4 block">THAO TÁC NHANH</span>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {actions.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="group relative flex flex-col items-center gap-3 overflow-hidden rounded-2xl border border-warm-200 bg-white px-4 py-5 text-center transition-all duration-300 hover:border-evergreen-300 hover:shadow-card-hover active:scale-[0.98]"
          >
            {/* Watermark */}
            <action.icon className="absolute -bottom-2 -right-2 h-16 w-16 text-warm-100 transition-transform duration-500 group-hover:scale-110 group-hover:text-evergreen-100" />
            {/* Icon */}
            <div className={`relative z-10 w-11 h-11 rounded-xl bg-gradient-to-br ${action.gradient} flex items-center justify-center shadow-sm`}>
              <action.icon className="h-5 w-5 text-white" />
            </div>
            <span className="relative z-10 text-xs font-semibold text-warm-800">{action.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
