"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { Clock } from "lucide-react";

interface LateTrendChartProps {
  data: { week: string; count: number }[];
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

export function LateTrendChart({ data }: LateTrendChartProps) {
  return (
    <div className="rounded-2xl border border-warm-200 bg-white p-6 shadow-soft transition-all duration-300 hover:shadow-card-hover">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-evergreen-100 flex items-center justify-center">
          <Clock className="h-4 w-4 text-evergreen-700" />
        </div>
        <span className="overline">XU HƯỚNG ĐI MUỘN</span>
      </div>
      {data.length === 0 ? (
        <div className="flex items-center justify-center h-[200px] text-sm text-warm-400">
          Chưa có dữ liệu
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="evergreenGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3D6B4F" stopOpacity={0.2} />
                <stop offset="100%" stopColor="#3D6B4F" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8E5DE" />
            <XAxis dataKey="week" tick={{ fontSize: 12, fill: "#8C8C80" }} stroke="#E8E5DE" />
            <YAxis tick={{ fontSize: 12, fill: "#8C8C80" }} stroke="#E8E5DE" allowDecimals={false} />
            <Tooltip
              {...tooltipStyle}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={(value: any) => [`${value} lần`, "Đi muộn"]}
            />
            <Area type="monotone" dataKey="count" stroke="#3D6B4F" strokeWidth={2.5} fill="url(#evergreenGradient)" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
