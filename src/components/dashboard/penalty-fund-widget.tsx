"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Banknote } from "lucide-react";
import { formatCurrency } from "@/lib/constants";

interface PenaltyFundWidgetProps {
  history: { month: string; amount: number }[];
  currentAmount: number;
}

const tooltipStyle = {
  contentStyle: {
    background: "#0D2B23",
    border: "none",
    borderRadius: "12px",
    color: "#F5F5F0",
    fontSize: "13px",
    padding: "12px 16px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
  },
  labelStyle: { color: "#D4D1C9", fontSize: "11px", fontWeight: 600, textTransform: "uppercase" as const, letterSpacing: "0.05em" },
};

export function PenaltyFundWidget({ history, currentAmount }: PenaltyFundWidgetProps) {
  return (
    <div className="rounded-2xl border border-warm-200 bg-white p-6 shadow-soft transition-all duration-300 hover:shadow-card-hover">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-evergreen-100 flex items-center justify-center">
            <Banknote className="h-4 w-4 text-evergreen-700" />
          </div>
          <span className="overline">QUỸ PHẠT 6 THÁNG</span>
        </div>
        <span className="text-sm font-mono font-bold text-evergreen-700">
          {formatCurrency(currentAmount)}đ
        </span>
      </div>
      {history.length === 0 ? (
        <div className="flex items-center justify-center h-[160px] text-sm text-warm-400">
          Chưa có dữ liệu
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={history}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8E5DE" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#8C8C80" }} stroke="#E8E5DE" />
            <YAxis tick={{ fontSize: 11, fill: "#8C8C80" }} stroke="#E8E5DE" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              {...tooltipStyle}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={(value: any) => [`${formatCurrency(value)}đ`, "Quỹ phạt"]}
            />
            <Bar dataKey="amount" fill="#3D6B4F" radius={[6, 6, 0, 0]} barSize={24} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
