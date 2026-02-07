"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { KpiCards } from "./kpi-cards";
import { LateTrendChart } from "./late-trend-chart";
import { HoursDistributionChart } from "./hours-distribution-chart";
import { ExemplaryWidget } from "./exemplary-widget";
import { PenaltyFundWidget } from "./penalty-fund-widget";
import { QuickActions } from "./quick-actions";
import { AIAnomalyAlerts } from "@/components/ai/ai-anomaly-alerts";

interface DashboardData {
  kpis: {
    totalEmployees: number;
    fullTimeCount: number;
    partTimeCount: number;
    lateThisMonth: number;
    lateLastMonth: number;
    lateChangePercent: number;
    penaltyFund: number;
    topExemplary: { name: string; points: number } | null;
    registrationStatus: { registered: number; total: number };
    scheduleStatus: string;
    totalPayroll: number;
    totalHours: number;
  };
  lateTrend: { week: string; count: number }[];
  hoursDistribution: { name: string; hours: number; type: string }[];
  exemplaryLeaderboard: {
    rank: number;
    name: string;
    points: number;
    totalShifts: number;
  }[];
  penaltyFundHistory: { month: string; amount: number }[];
}

export function DashboardView({ isBoss }: { isBoss: boolean }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await fetch("/api/dashboard");
        const json = await res.json();
        setData(json);
      } catch {
        // ignore
      }
      setLoading(false);
    }
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-warm-400" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-20 text-warm-500">
        Lỗi tải dashboard
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <KpiCards />

      {isBoss && (
        <div className="grid gap-6 md:grid-cols-2">
          <LateTrendChart data={data.lateTrend} />
          <HoursDistributionChart data={data.hoursDistribution} />
          <ExemplaryWidget leaderboard={data.exemplaryLeaderboard} />
          <PenaltyFundWidget
            history={data.penaltyFundHistory}
            currentAmount={data.kpis.penaltyFund}
          />
        </div>
      )}

      {isBoss && <QuickActions isBoss={isBoss} />}

      {isBoss && (
        <div className="rounded-2xl border border-warm-200 bg-white p-6 shadow-card">
          <AIAnomalyAlerts maxItems={3} />
        </div>
      )}
    </div>
  );
}
