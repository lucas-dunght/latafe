"use client";

import { BarChart, Bar, XAxis, YAxis, Cell, ResponsiveContainer, ReferenceLine } from "recharts";

interface WaterfallStep {
  label: string;
  amount: number;
  type: "start" | "add" | "sub" | "total";
}

interface WaterfallChartProps {
  steps: WaterfallStep[];
}

const TYPE_COLORS = {
  start: "#3D6B4F",
  add: "#6BA06B",
  sub: "#C53030",
  total: "#D97706",
};

function formatAmount(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}tr`;
  if (abs >= 1_000) return `${(v / 1_000).toFixed(0)}k`;
  return v.toString();
}

export function WaterfallChart({ steps }: WaterfallChartProps) {
  // Calculate running totals for positioning
  let running = 0;
  const chartData = steps.map((step) => {
    if (step.type === "start") {
      running = step.amount;
      return { ...step, base: 0, bar: step.amount };
    }
    if (step.type === "total") {
      return { ...step, base: 0, bar: step.amount };
    }
    const base = running;
    if (step.type === "add") {
      running += step.amount;
      return { ...step, base, bar: step.amount };
    }
    // sub
    running += step.amount; // amount is negative
    return { ...step, base: running, bar: Math.abs(step.amount) };
  });

  return (
    <div className="w-full h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 30, right: 10, left: 10, bottom: 5 }}>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#787870" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide />
          <ReferenceLine y={0} stroke="#E8E8E3" />
          {/* Invisible base */}
          <Bar dataKey="base" stackId="stack" fill="transparent" />
          {/* Visible bar */}
          <Bar dataKey="bar" stackId="stack" radius={[4, 4, 0, 0]} label={{
            position: "top",
            fontSize: 11,
            fontWeight: 600,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            formatter: ((...args: any[]) => {
              const idx = args[2] as number | undefined;
              if (idx === undefined) return "";
              const step = steps[idx];
              if (!step) return "";
              if (step.type === "sub") return `-${formatAmount(Math.abs(step.amount))}`;
              if (step.type === "add") return `+${formatAmount(step.amount)}`;
              return `${formatAmount(step.amount)}đ`;
            }) as any,
          }}>
            {chartData.map((entry, i) => (
              <Cell key={i} fill={TYPE_COLORS[entry.type]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
