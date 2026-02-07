"use client";

import { Crown, Trophy, Medal, Award } from "lucide-react";
import { cn } from "@/lib/utils";

interface PodiumEntry {
  rank: 1 | 2 | 3;
  name: string;
  code: string;
  points: number;
}

interface LeaderboardPodiumProps {
  entries: PodiumEntry[];
  runners?: { name: string; points: number }[];
  metric?: string;
}

const PODIUM = {
  1: {
    h: "h-[110px]",
    avatar: 52,
    bg: "bg-gradient-to-t from-gold-600 to-gold-400",
    ring: "ring-gold-400",
    medalIcon: Trophy,
    medalColor: "text-gold-400",
  },
  2: {
    h: "h-[75px]",
    avatar: 44,
    bg: "bg-gradient-to-t from-warm-500 to-warm-400",
    ring: "ring-warm-300",
    medalIcon: Medal,
    medalColor: "text-warm-300",
  },
  3: {
    h: "h-[55px]",
    avatar: 44,
    bg: "bg-gradient-to-t from-amber-700 to-amber-500",
    ring: "ring-amber-500",
    medalIcon: Award,
    medalColor: "text-amber-500",
  },
};

const AVATAR_BG = ["bg-evergreen-700", "bg-evergreen-600", "bg-evergreen-800"];

export function LeaderboardPodium({
  entries,
  runners,
  metric = "điểm gương mẫu",
}: LeaderboardPodiumProps) {
  // Order: 2nd, 1st, 3rd for visual layout
  const ordered = [
    entries.find((e) => e.rank === 2),
    entries.find((e) => e.rank === 1),
    entries.find((e) => e.rank === 3),
  ].filter(Boolean) as PodiumEntry[];

  if (ordered.length === 0) return null;

  return (
    <div>
      <div className="flex items-end justify-center gap-3">
        {ordered.map((entry) => {
          const cfg = PODIUM[entry.rank];
          return (
            <div key={entry.rank} className="flex flex-col items-center">
              {/* Avatar */}
              <div className="relative mb-2">
                {entry.rank === 1 && (
                  <Crown className="absolute -top-5 left-1/2 -translate-x-1/2 h-5 w-5 text-gold-400" />
                )}
                <div
                  className={cn(
                    "flex items-center justify-center rounded-full text-white font-bold ring-4",
                    cfg.ring,
                    AVATAR_BG[entry.rank - 1]
                  )}
                  style={{ width: cfg.avatar, height: cfg.avatar, fontSize: cfg.avatar * 0.38 }}
                >
                  {entry.name.charAt(0).toUpperCase()}
                </div>
              </div>

              {/* Podium block */}
              <div className={cn("flex flex-col items-center justify-start rounded-t-xl w-[90px] pt-2 px-2", cfg.h, cfg.bg)}>
                <cfg.medalIcon className={cn("h-4 w-4", cfg.medalColor)} />
                <span className="text-xs font-bold text-white truncate max-w-full">{entry.name}</span>
                <span className="text-[11px] font-semibold text-white/80">{entry.points}đ</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Runners up */}
      {runners && runners.length > 0 && (
        <p className="text-center mt-3 text-xs text-warm-500">
          {runners.map((r, i) => `${i + 4}. ${r.name} (${r.points}đ)`).join(" • ")}
        </p>
      )}
      <p className="text-center mt-1 text-[10px] text-warm-400 uppercase tracking-wider">{metric}</p>
    </div>
  );
}
