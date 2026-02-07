"use client";

import { cn } from "@/lib/utils";

interface GradientProgressProps {
  value: number;
  max?: number;
  label?: string;
  showPercent?: boolean;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  height?: "sm" | "md" | "lg";
  variant?: "auto" | "green" | "gold";
}

function getGradient(value: number, variant: string): string {
  if (variant === "green") return "linear-gradient(90deg, #3D6B4F, #6BA06B)";
  if (variant === "gold") return "linear-gradient(90deg, #B8935A, #D4A760)";
  // auto
  if (value >= 70) return "linear-gradient(90deg, #3D6B4F, #6BA06B)";
  if (value >= 40) return "linear-gradient(90deg, #B8935A, #D4A760)";
  return "linear-gradient(90deg, #C53030, #E53E3E)";
}

const SIZE_MAP = { sm: "h-1", md: "h-2", lg: "h-3" };

export function GradientProgress({
  value,
  max = 100,
  label,
  showPercent = true,
  showLabel = false,
  size,
  height,
  variant = "auto",
}: GradientProgressProps) {
  const pct = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0;
  const barSize = height || size || "md";
  const shouldShowLabel = showLabel || showPercent;

  return (
    <div>
      {(label || shouldShowLabel) && (
        <div className="flex items-center justify-between mb-1.5">
          {label && <span className="text-xs font-medium text-warm-700">{label}</span>}
          {shouldShowLabel && (
            <span className="text-xs font-semibold tabular-nums text-warm-600">{Math.round(pct)}%</span>
          )}
        </div>
      )}
      <div className={cn("w-full rounded-full bg-warm-100 overflow-hidden", SIZE_MAP[barSize])}>
        <div
          className="h-full rounded-full transition-all duration-800 ease-out"
          style={{
            width: `${pct}%`,
            background: getGradient(pct, variant),
          }}
        />
      </div>
    </div>
  );
}
