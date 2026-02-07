"use client";

import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: "green" | "gold" | "danger" | "auto";
  positive?: "up" | "down";
  showDot?: boolean;
  showTrend?: boolean;
}

const COLORS = {
  green: "#3D6B4F",
  gold: "#D97706",
  danger: "#C53030",
};

export function Sparkline({
  data,
  width = 72,
  height = 20,
  color = "auto",
  positive = "up",
  showDot = true,
  showTrend = true,
}: SparklineProps) {
  if (!data || data.length < 2) return null;

  const first = data[0];
  const last = data[data.length - 1];
  const change = first === 0 ? 0 : ((last - first) / first) * 100;

  let resolvedColor: string;
  let trendDir: "up" | "down" | "flat";

  if (Math.abs(change) <= 5) {
    trendDir = "flat";
    resolvedColor = color === "auto" ? COLORS.gold : COLORS[color];
  } else if (last > first) {
    trendDir = "up";
    if (color === "auto") {
      resolvedColor = positive === "up" ? COLORS.green : COLORS.danger;
    } else {
      resolvedColor = COLORS[color];
    }
  } else {
    trendDir = "down";
    if (color === "auto") {
      resolvedColor = positive === "down" ? COLORS.green : COLORS.danger;
    } else {
      resolvedColor = COLORS[color];
    }
  }

  const pad = 2;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (v - min) / range) * (height - pad * 2);
    return { x, y };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const lastPt = points[points.length - 1];

  // Area polygon
  const areaPoints = [
    `${points[0].x},${height}`,
    ...points.map((p) => `${p.x},${p.y}`),
    `${lastPt.x},${height}`,
  ].join(" ");

  return (
    <div className="inline-flex items-center gap-1">
      <svg width={width} height={height} className="shrink-0">
        <polygon points={areaPoints} fill={resolvedColor} opacity={0.08} />
        <polyline
          points={polyline}
          fill="none"
          stroke={resolvedColor}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {showDot && (
          <circle cx={lastPt.x} cy={lastPt.y} r={2.5} fill={resolvedColor} />
        )}
      </svg>
      {showTrend && (
        <>
          {trendDir === "up" && (
            <TrendingUp className="h-3 w-3" style={{ color: resolvedColor }} />
          )}
          {trendDir === "down" && (
            <TrendingDown className="h-3 w-3" style={{ color: resolvedColor }} />
          )}
          {trendDir === "flat" && (
            <Minus className="h-3 w-3 text-warm-400" />
          )}
        </>
      )}
    </div>
  );
}
