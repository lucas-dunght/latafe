"use client";

import { Trophy } from "lucide-react";
import { LeaderboardPodium } from "@/components/visuals/leaderboard-podium";

interface ExemplaryWidgetProps {
  leaderboard: {
    rank: number;
    name: string;
    points: number;
    totalShifts: number;
  }[];
}

export function ExemplaryWidget({ leaderboard }: ExemplaryWidgetProps) {
  const top3 = leaderboard
    .filter((e) => e.rank <= 3)
    .map((e) => ({
      rank: e.rank as 1 | 2 | 3,
      name: e.name,
      code: `NV${String(e.rank).padStart(2, "0")}`,
      points: e.points,
    }));

  const runners = leaderboard
    .filter((e) => e.rank > 3 && e.rank <= 5)
    .map((e) => ({ name: e.name, points: e.points }));

  return (
    <div className="rounded-2xl border border-warm-200 bg-white p-6 shadow-soft text-warm-900">
      <div className="flex items-center gap-2 mb-5">
        <div className="w-8 h-8 rounded-lg bg-evergreen-100 flex items-center justify-center">
          <Trophy className="h-4 w-4 text-evergreen-700" />
        </div>
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-warm-600">
          BXH Gương mẫu
        </span>
      </div>
      {top3.length === 0 ? (
        <div className="flex items-center justify-center h-[120px] text-sm text-warm-500">
          Chưa có dữ liệu
        </div>
      ) : (
        <LeaderboardPodium entries={top3} runners={runners} />
      )}
    </div>
  );
}
