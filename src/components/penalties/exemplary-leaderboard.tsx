"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LeaderboardPodium } from "@/components/visuals/leaderboard-podium";

interface LeaderboardEntry {
  employeeId: string;
  name: string;
  employeeCode: string;
  totalPoints: number;
  totalMorningShifts: number;
  avgClockIn: string;
  avgClockOut: string;
}

interface ExemplaryLeaderboardProps {
  month: string;
}

const MEDALS = ["", "", ""];

export function ExemplaryLeaderboard({ month }: ExemplaryLeaderboardProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/exemplary/leaderboard?month=${month}`
      );
      const data = await res.json();
      setLeaderboard(data.leaderboard || []);
    } catch {
      // ignore
    }
  }, [month]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  if (leaderboard.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-warm-500">
          Chưa có dữ liệu gương mẫu tháng này
        </CardContent>
      </Card>
    );
  }

  const topTwo = leaderboard.slice(0, 2).filter((e) => e.totalPoints > 0);

  const top3 = leaderboard
    .slice(0, 3)
    .filter((e) => e.totalPoints > 0)
    .map((e, i) => ({
      rank: (i + 1) as 1 | 2 | 3,
      name: e.name,
      code: e.employeeCode,
      points: e.totalPoints,
    }));

  const runners = leaderboard
    .slice(3, 5)
    .filter((e) => e.totalPoints > 0)
    .map((e) => ({ name: e.name, points: e.totalPoints }));

  return (
    <div className="space-y-4">
      {/* Podium Visual */}
      {top3.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <LeaderboardPodium entries={top3} runners={runners} />
          </CardContent>
        </Card>
      )}

      {/* Criteria */}
      <Card className="border-evergreen-200 bg-evergreen-50/50">
        <CardContent className="p-4 text-sm text-evergreen-700">
          <p className="font-medium mb-1">Tiêu chí gương mẫu:</p>
          <ul className="space-y-1 text-xs text-evergreen-600">
            <li>Đi làm trước 06:55 (ca sáng) = +1 điểm/ngày</li>
            <li>Nếu 2 NV bằng điểm: ai đi sớm hơn + về muộn hơn xếp trên</li>
            <li>Top 1-2: Thưởng 1 ly đồ uống miễn phí</li>
          </ul>
        </CardContent>
      </Card>

      {/* Leaderboard table */}
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">#</TableHead>
              <TableHead>Mã NV</TableHead>
              <TableHead>Tên</TableHead>
              <TableHead className="text-right">Điểm</TableHead>
              <TableHead className="text-right">Avg vào</TableHead>
              <TableHead className="text-right">Avg về</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leaderboard.map((e, i) => (
              <TableRow
                key={e.employeeId}
                className={i < 2 ? "bg-evergreen-50/50" : ""}
              >
                <TableCell className="font-medium">
                  {MEDALS[i] || i + 1}
                </TableCell>
                <TableCell className="font-mono text-xs text-warm-400">
                  {e.employeeCode}
                </TableCell>
                <TableCell className="font-medium">{e.name}</TableCell>
                <TableCell className="text-right">
                  <span className="font-mono font-bold">
                    {e.totalPoints}
                  </span>
                  <span className="text-xs text-warm-400">
                    /{e.totalMorningShifts}
                  </span>
                </TableCell>
                <TableCell className="text-right font-mono text-xs">
                  {e.avgClockIn}
                </TableCell>
                <TableCell className="text-right font-mono text-xs">
                  {e.avgClockOut}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Awards */}
      {topTwo.length > 0 && (
        <Card className="border-gold-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gold-700">
              Khen thưởng tháng này
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {topTwo.map((e, i) => (
                <div
                  key={e.employeeId}
                  className="flex items-center gap-3 rounded-lg bg-gold-50 px-4 py-3"
                >
                  <span className="text-lg">{MEDALS[i]}</span>
                  <div>
                    <p className="font-medium text-gold-800">{e.name}</p>
                    <p className="text-xs text-gold-600">
                      {e.totalPoints} điểm — {i === 0 ? "Giải nhất" : "Giải nhì"}
                    </p>
                  </div>
                </div>
              ))}
              <p className="text-xs text-gold-500 mt-2">
                Thưởng: 1 ly đồ uống miễn phí mỗi tuần
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
