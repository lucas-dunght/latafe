"use client";

import { cn } from "@/lib/utils";

interface Person {
  name: string;
  code: string;
}

interface AvatarStackProps {
  people: Person[];
  max?: number;
  size?: "sm" | "md" | "lg";
  label?: string;
}

const SIZE_MAP = {
  sm: { px: 28, text: "text-[10px]", ring: "ring-2", offset: "-ml-2" },
  md: { px: 36, text: "text-xs", ring: "ring-2", offset: "-ml-2.5" },
  lg: { px: 44, text: "text-sm", ring: "ring-[3px]", offset: "-ml-3" },
};

const BG_COLORS = [
  "bg-evergreen-700",
  "bg-evergreen-600",
  "bg-gold-600",
  "bg-evergreen-800",
  "bg-gold-700",
  "bg-evergreen-500",
];

export function AvatarStack({
  people,
  max = 4,
  size = "md",
  label,
}: AvatarStackProps) {
  const s = SIZE_MAP[size];
  const visible = people.slice(0, max);
  const overflow = people.length - max;

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center">
        {visible.map((person, i) => (
          <div
            key={person.code}
            className={cn(
              "relative flex items-center justify-center rounded-full text-white font-bold shrink-0",
              s.ring,
              "ring-white",
              s.text,
              BG_COLORS[i % BG_COLORS.length],
              i > 0 && s.offset
            )}
            style={{ width: s.px, height: s.px, zIndex: max - i }}
            title={`${person.name} (${person.code})`}
          >
            {person.name.charAt(0).toUpperCase()}
          </div>
        ))}
        {overflow > 0 && (
          <div
            className={cn(
              "relative flex items-center justify-center rounded-full bg-warm-200 text-warm-600 font-semibold shrink-0",
              s.ring,
              "ring-white",
              s.text,
              s.offset
            )}
            style={{ width: s.px, height: s.px, zIndex: 0 }}
          >
            +{overflow}
          </div>
        )}
      </div>
      {label && (
        <span className="text-xs text-warm-500">{label}</span>
      )}
    </div>
  );
}
