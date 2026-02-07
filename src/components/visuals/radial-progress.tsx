"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface RadialProgressProps {
  value: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  label?: string;
  showFraction?: boolean;
  variant?: "green" | "gold" | "danger" | "auto";
}

const SIZE_PX = { sm: 48, md: 72, lg: 96 };

function getColor(pct: number, variant: string): string {
  if (variant !== "auto") {
    const map: Record<string, string> = { green: "#3D6B4F", gold: "#D97706", danger: "#C53030" };
    return map[variant] || "#3D6B4F";
  }
  if (pct >= 70) return "#3D6B4F";
  if (pct >= 40) return "#D97706";
  return "#C53030";
}

export function RadialProgress({
  value,
  max = 100,
  size = "md",
  label,
  showFraction = false,
  variant = "auto",
}: RadialProgressProps) {
  const px = SIZE_PX[size];
  const pct = max > 0 ? (value / max) * 100 : 0;
  const r = 42;
  const circumference = 2 * Math.PI * r;
  const color = getColor(pct, variant);

  const [offset, setOffset] = useState(circumference);
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setOffset(circumference * (1 - Math.min(pct, 100) / 100));
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [circumference, pct]);

  const fontSize = size === "sm" ? 16 : size === "md" ? 20 : 26;
  const subSize = size === "sm" ? 8 : size === "md" ? 9 : 10;

  return (
    <div className="inline-flex flex-col items-center">
      <svg
        ref={ref}
        width={px}
        height={px}
        viewBox="0 0 100 100"
        className="shrink-0"
      >
        {/* Track */}
        <circle
          cx={50}
          cy={50}
          r={r}
          fill="none"
          stroke="#E8E8E3"
          strokeWidth={6}
        />
        {/* Progress */}
        <circle
          cx={50}
          cy={50}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 50 50)"
          style={{ transition: "stroke-dashoffset 1s ease-out" }}
        />
        {/* Center text */}
        <text
          x={50}
          y={showFraction ? 48 : 52}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={color}
          fontSize={fontSize}
          fontWeight={700}
          fontFamily="var(--font-geist-sans)"
        >
          {showFraction ? value : `${Math.round(pct)}%`}
        </text>
        {showFraction && (
          <text
            x={50}
            y={64}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#9E9E94"
            fontSize={subSize}
          >
            / {max}
          </text>
        )}
      </svg>
      {label && (
        <span className="mt-1 text-[10px] font-medium text-warm-500 uppercase tracking-wider">
          {label}
        </span>
      )}
    </div>
  );
}
