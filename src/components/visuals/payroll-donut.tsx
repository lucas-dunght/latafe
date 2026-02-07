"use client";

import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface DonutSlice {
  label: string;
  amount: number;
  type: "income" | "deduction";
}

interface PayrollDonutProps {
  slices: DonutSlice[];
  netPay: number;
}

const INCOME_COLORS = ["#3D6B4F", "#6BA06B", "#D97706", "#B8935A", "#8DBF8D"];
const DEDUCTION_COLOR = "#C53030";

function formatCurrency(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}tr`;
  return v.toLocaleString("vi-VN");
}

export function PayrollDonut({ slices, netPay }: PayrollDonutProps) {
  const incomeSlices = slices.filter((s) => s.type === "income");
  const deductionSlices = slices.filter((s) => s.type === "deduction");
  const totalDeduction = deductionSlices.reduce((s, d) => s + d.amount, 0);

  let colorIdx = 0;
  const pieData = incomeSlices.map((s) => ({
    name: s.label,
    value: s.amount,
    color: INCOME_COLORS[colorIdx++ % INCOME_COLORS.length],
  }));

  return (
    <div className="flex items-center gap-6">
      {/* Donut */}
      <div className="relative w-[180px] h-[180px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={2}
              cornerRadius={4}
              dataKey="value"
              stroke="none"
            >
              {pieData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[9px] uppercase tracking-wider text-warm-400 font-bold">Thực lĩnh</span>
          <span className="text-lg font-bold text-warm-900 tabular-nums">{formatCurrency(netPay)}</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 space-y-2">
        {pieData.map((item) => (
          <div key={item.name} className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
            <span className="text-xs text-warm-600 flex-1">{item.name}</span>
            <span className="text-xs font-medium tabular-nums text-warm-800">{item.value.toLocaleString("vi-VN")}</span>
          </div>
        ))}
        {totalDeduction > 0 && (
          <div className="pt-2 border-t border-warm-200">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: DEDUCTION_COLOR }} />
              <span className="text-xs text-warm-600 flex-1">Khấu trừ</span>
              <span className="text-xs font-medium tabular-nums text-red-600">-{totalDeduction.toLocaleString("vi-VN")}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
