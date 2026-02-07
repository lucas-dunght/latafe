"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Timer } from "lucide-react";

interface HoursDistributionChartProps {
  data: { name: string; hours: number; type: string }[];
}

const TYPE_COLORS: Record<string, string> = {
  FULL_TIME: "#166534",
  PART_TIME: "#5A9E6F",
  MANAGER: "#0A1F1A",
};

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

export function HoursDistributionChart({ data }: HoursDistributionChartProps) {
  const chartData = data.slice(0, 10).map((d) => ({
    ...d,
    fill: TYPE_COLORS[d.type] || "#5C5C52",
  }));

  return (
    <div className="rounded-2xl border border-warm-200 bg-white p-6 shadow-soft transition-all duration-300 hover:shadow-card-hover">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-evergreen-100 flex items-center justify-center">
          <Timer className="h-4 w-4 text-evergreen-700" />
        </div>
        <span className="overline">PHÂN BỔ GIỜ LÀM (TOP 10)</span>
      </div>
      {chartData.length === 0 ? (
        <div className="flex items-center justify-center h-[200px] text-sm text-warm-400">
          Chưa có dữ liệu
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={Math.max(200, chartData.length * 32)}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8E5DE" />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#8C8C80" }} stroke="#E8E5DE" unit="h" />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#8C8C80" }} stroke="#E8E5DE" width={80} />
              <Tooltip
                {...tooltipStyle}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                formatter={(value: any) => [`${value}h`, "Giờ làm"]}
              />
              <Bar dataKey="hours" radius={[0, 6, 6, 0]} barSize={18}>
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-3 text-xs text-warm-600 justify-center">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-evergreen-700" />
              Full-time
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-evergreen-500" />
              Part-time
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-evergreen-950" />
              Quản lý
            </span>
          </div>
        </>
      )}
    </div>
  );
}
