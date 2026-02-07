"use client";

import { useEffect, useRef, useState } from "react";

interface GaugeMeterProps {
  value: number;
  label?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_PX = { sm: 120, md: 160, lg: 200 };

function getDescription(v: number): { text: string; color: string } {
  if (v <= 30) return { text: "Cần cải thiện ngay", color: "#C53030" };
  if (v <= 50) return { text: "Dưới trung bình", color: "#787870" };
  if (v <= 70) return { text: "Trung bình", color: "#D97706" };
  if (v <= 85) return { text: "Tốt — ổn định", color: "#3D6B4F" };
  return { text: "Xuất sắc", color: "#4D8B4D" };
}

export function GaugeMeter({ value, label, size = "md" }: GaugeMeterProps) {
  const px = SIZE_PX[size];
  const clamped = Math.min(Math.max(value, 0), 100);
  const desc = getDescription(clamped);

  const [angle, setAngle] = useState(-90);
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setAngle(-90 + (clamped / 100) * 180);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [clamped]);

  // Arc path helper
  const arcPath = (startAngle: number, endAngle: number, r: number) => {
    const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
    const x1 = 50 + r * Math.cos(toRad(startAngle));
    const y1 = 50 + r * Math.sin(toRad(startAngle));
    const x2 = 50 + r * Math.cos(toRad(endAngle));
    const y2 = 50 + r * Math.sin(toRad(endAngle));
    const large = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  };

  // Needle endpoint
  const needleAngle = ((angle + 90) * Math.PI) / 180;
  const nx = 50 + 32 * Math.cos(needleAngle - Math.PI);
  const ny = 50 + 32 * Math.sin(needleAngle - Math.PI);

  const fontSize = size === "sm" ? 18 : size === "md" ? 22 : 28;

  return (
    <div className="inline-flex flex-col items-center">
      <svg ref={ref} width={px} height={px * 0.65} viewBox="0 0 100 65">
        {/* Danger zone 0-40% */}
        <path d={arcPath(-90, -90 + 72, 40)} fill="none" stroke="#FEE2E2" strokeWidth={8} strokeLinecap="round" />
        {/* Gold zone 40-70% */}
        <path d={arcPath(-90 + 72, -90 + 126, 40)} fill="none" stroke="#FEF3C7" strokeWidth={8} strokeLinecap="round" />
        {/* Green zone 70-100% */}
        <path d={arcPath(-90 + 126, 90, 40)} fill="none" stroke="#DCE8DC" strokeWidth={8} strokeLinecap="round" />

        {/* Needle */}
        <line
          x1={50}
          y1={50}
          x2={nx}
          y2={ny}
          stroke="#343430"
          strokeWidth={2.5}
          strokeLinecap="round"
          style={{ transition: "all 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
        />
        <circle cx={50} cy={50} r={4} fill="#343430" />

        {/* Value */}
        <text x={50} y={50} textAnchor="middle" dy={-10} fontSize={fontSize} fontWeight={700} fill={desc.color} fontFamily="var(--font-geist-sans)">
          {clamped}
        </text>
      </svg>
      <p className="text-xs font-semibold" style={{ color: desc.color }}>{desc.text}</p>
      {label && <p className="text-[10px] text-warm-400 mt-0.5">{label}</p>}
    </div>
  );
}
