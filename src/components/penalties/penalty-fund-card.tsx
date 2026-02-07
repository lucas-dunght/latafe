"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/constants";
import { ComparisonBar } from "@/components/visuals/comparison-bar";
import { AnimatedCounter } from "@/components/visuals/animated-counter";

interface FundData {
  fund: { totalAmount: number; topContributorId: string | null };
  topContributor: {
    id: string;
    name: string;
    employeeCode: string;
    lateCount: number;
    totalPenalty: number;
  } | null;
  contributions: { employeeId: string; name: string; total: number }[];
  history: { month: string; totalAmount: number }[];
}

interface PenaltyFundCardProps {
  month: string;
}

export function PenaltyFundCard({ month }: PenaltyFundCardProps) {
  const [data, setData] = useState<FundData | null>(null);

  const fetchFund = useCallback(async () => {
    try {
      const res = await fetch(`/api/penalties/fund?month=${month}`);
      const d = await res.json();
      setData(d);
    } catch {
      // ignore
    }
  }, [month]);

  useEffect(() => {
    fetchFund();
  }, [fetchFund]);

  if (!data) return null;

  const maxContribution = Math.max(
    ...data.contributions.map((c) => c.total),
    1
  );

  return (
    <div className="space-y-4">
      {/* Main fund card */}
      <Card className="border-gold-200 bg-gradient-to-br from-gold-50 to-gold-100">
        <CardContent className="p-6 text-center">
          <p className="text-sm text-gold-600 font-medium mb-2">
            Quỹ phạt tháng
          </p>
          <p className="text-3xl font-bold text-gold-700 font-mono">
            <AnimatedCounter value={data.fund.totalAmount} format="currency" className="font-mono" />
            <span className="text-lg ml-1">VNĐ</span>
          </p>
        </CardContent>
      </Card>

      {/* Top contributor */}
      {data.topContributor && data.topContributor.totalPenalty > 0 && (
        <Card className="border-evergreen-200">
          <CardContent className="p-5">
            <p className="text-sm font-medium text-evergreen-700 mb-3">
              "Vinh danh" — Đóng góp nhiều nhất
            </p>
            <div className="rounded-lg bg-evergreen-50 p-4">
              <p className="font-bold text-evergreen-800">
                {data.topContributor.name} ({data.topContributor.employeeCode})
              </p>
              <p className="text-sm text-evergreen-700 mt-1">
                {formatCurrency(data.topContributor.totalPenalty)}đ —{" "}
                {data.topContributor.lateCount} lần đi muộn
              </p>
              <p className="text-xs text-evergreen-600 mt-2 italic">
                "Cảm ơn bạn đã đóng góp cho quỹ béo và mong tháng sau không
                như vậy"
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Contributions bar chart */}
      {data.contributions.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-warm-700">
              Đóng góp theo NV
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ComparisonBar
              segments={data.contributions.map((c, i) => ({
                label: c.name,
                value: c.total,
                color: ["#D97706", "#B8935A", "#C53030", "#3D6B4F", "#6BA06B"][i % 5],
              }))}
              height="md"
            />
            <div className="space-y-2">
              {data.contributions.map((c) => (
                <div key={c.employeeId} className="flex items-center justify-between text-xs">
                  <span className="text-warm-600">{c.name}</span>
                  <span className="font-mono font-medium text-warm-800">
                    {formatCurrency(c.total)}đ
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* History */}
      {data.history.length > 1 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-warm-700">
              Lịch sử quỹ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {data.history.map((h) => {
                const d = new Date(h.month);
                return (
                  <div
                    key={h.month}
                    className="text-xs bg-warm-50 rounded px-3 py-2"
                  >
                    <span className="text-warm-500">
                      T{d.getMonth() + 1}/{d.getFullYear()}
                    </span>
                    :{" "}
                    <span className="font-mono font-medium">
                      {formatCurrency(h.totalAmount)}đ
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
