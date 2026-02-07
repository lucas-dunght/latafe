"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  format?: "number" | "currency" | "compact" | "hours" | "percent";
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}

function formatValue(v: number, format: string, decimals: number): string {
  if (format === "compact") {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}tr`;
    if (v >= 1_000) return `${(v / 1_000).toFixed(v >= 100_000 ? 0 : 1)}k`;
    return v.toFixed(decimals);
  }
  if (format === "currency" || format === "number") {
    return v.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  if (format === "hours") return v.toFixed(decimals === 0 ? 1 : decimals);
  if (format === "percent") return v.toFixed(decimals);
  return v.toFixed(decimals);
}

export function AnimatedCounter({
  value,
  duration = 800,
  format = "number",
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
}: AnimatedCounterProps) {
  const [display, setDisplay] = useState("0");
  const ref = useRef<HTMLSpanElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;

          if (prefersReduced || value === 0) {
            setDisplay(formatValue(value, format, decimals));
            return;
          }

          const start = performance.now();
          const step = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
            const current = eased * value;
            setDisplay(formatValue(current, format, decimals));
            if (progress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value, duration, format, decimals]);

  // Update when value changes after initial animation
  useEffect(() => {
    if (hasAnimated.current) {
      setDisplay(formatValue(value, format, decimals));
    }
  }, [value, format, decimals]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {prefix}{display}{suffix}
    </span>
  );
}
