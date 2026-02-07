"use client";

import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  Clock,
  CalendarCheck,
  CalendarDays,
  AlertTriangle,
  Banknote,
  Star,
  ArrowUpRight,
} from "lucide-react";
import { getRegistrationTargetWeek, getWeekStart } from "@/lib/week-utils";
import { formatCurrency } from "@/lib/constants";
import { AnimatedCounter } from "@/components/visuals/animated-counter";
import { RadialProgress } from "@/components/visuals/radial-progress";

interface Stats {
  total: number;
  official: number;
  probation: number;
  inactive: number;
  registeredCount: number;
  activeCount: number;
  scheduleStatus: string;
  lateCount: number;
  penaltyFund: number;
  topExemplary: string;
  topExemplaryPoints: number;
}

export function KpiCards() {
  const [stats, setStats] = useState<Stats>({
    total: 0, official: 0, probation: 0, inactive: 0,
    registeredCount: 0, activeCount: 0, scheduleStatus: "",
    lateCount: 0, penaltyFund: 0, topExemplary: "", topExemplaryPoints: 0,
  });

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/employees?limit=999");
        const data = await res.json();
        const employees = data.data || [];
        const activeCount = employees.filter(
          (e: { status: string }) => e.status === "OFFICIAL" || e.status === "PROBATION"
        ).length;

        const nextWeek = getRegistrationTargetWeek();
        let registeredCount = 0;
        try {
          const regRes = await fetch(`/api/registration?weekStart=${nextWeek.toISOString()}`);
          const regData = await regRes.json();
          if (regData.summary) registeredCount = regData.summary.registered || 0;
        } catch { /* ignore */ }

        const thisWeek = getWeekStart(new Date());
        let scheduleStatus = "";
        try {
          const schRes = await fetch(`/api/schedule?weekStart=${thisWeek.toISOString()}`);
          const schData = await schRes.json();
          if (schData.schedule) scheduleStatus = schData.schedule.status;
        } catch { /* ignore */ }

        const thisMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        let lateCount = 0;
        let penaltyFund = 0;
        let topExemplary = "";
        let topExemplaryPoints = 0;
        try {
          const attRes = await fetch(`/api/attendance/summary?month=${thisMonth.toISOString()}`);
          const attData = await attRes.json();
          lateCount = attData.late || 0;
        } catch { /* ignore */ }
        try {
          const fundRes = await fetch(`/api/penalties/fund?month=${thisMonth.toISOString()}`);
          const fundData = await fundRes.json();
          penaltyFund = fundData.fund?.totalAmount || 0;
        } catch { /* ignore */ }
        try {
          const lbRes = await fetch(`/api/exemplary/leaderboard?month=${thisMonth.toISOString()}`);
          const lbData = await lbRes.json();
          if (lbData.leaderboard && lbData.leaderboard.length > 0) {
            topExemplary = lbData.leaderboard[0].name;
            topExemplaryPoints = lbData.leaderboard[0].totalPoints;
          }
        } catch { /* ignore */ }

        setStats({
          total: employees.length,
          official: employees.filter((e: { status: string }) => e.status === "OFFICIAL").length,
          probation: employees.filter((e: { status: string }) => e.status === "PROBATION").length,
          inactive: 0, registeredCount, activeCount, scheduleStatus,
          lateCount, penaltyFund, topExemplary, topExemplaryPoints,
        });
      } catch { /* ignore */ }
    }
    fetchStats();
  }, []);

  const scheduleLabel = stats.scheduleStatus === "APPROVED" ? "Đã duyệt"
    : stats.scheduleStatus === "LOCKED" ? "Đã khóa"
    : stats.scheduleStatus === "DRAFT" ? "Bản nháp"
    : "Chưa có";

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Card 1: Tổng nhân viên */}
      <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] animate-fade-in stagger-1 bg-gradient-to-br from-evergreen-700 via-evergreen-600 to-evergreen-800 text-white shadow-lg">
        <Users className="absolute -bottom-3 -right-3 h-20 w-20 text-white/10 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
        <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
          <ArrowUpRight className="h-3.5 w-3.5 text-white" />
        </div>
        <p className="text-sm font-semibold mb-2 text-white/90">Tổng nhân viên</p>
        <p className="text-3xl font-bold tracking-tight">
          <AnimatedCounter value={stats.total} className="font-mono" />
        </p>
      </div>

      {/* Card 2: Chính thức */}
      <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] animate-fade-in stagger-2 bg-white border border-warm-200 shadow-card">
        <UserCheck className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
        <p className="text-sm font-semibold mb-2 text-warm-600">Chính thức</p>
        <p className="text-3xl font-bold tracking-tight text-warm-900">
          <AnimatedCounter value={stats.official} className="font-mono" />
        </p>
      </div>

      {/* Card 3: Thử việc */}
      <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] animate-fade-in stagger-3 bg-white border border-warm-200 shadow-card">
        <Clock className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
        <p className="text-sm font-semibold mb-2 text-warm-600">Thử việc</p>
        <p className="text-3xl font-bold tracking-tight text-warm-900">
          <AnimatedCounter value={stats.probation} className="font-mono" />
        </p>
      </div>

      {/* Card 4: Đăng ký tuần sau — RadialProgress */}
      <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] animate-fade-in stagger-4 bg-white border border-warm-200 shadow-card">
        <CalendarCheck className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
        <p className="text-sm font-semibold mb-2 text-warm-600">Đăng ký tuần sau</p>
        <div className="flex items-center gap-3">
          <RadialProgress
            value={stats.registeredCount}
            max={stats.activeCount || 1}
            size="sm"
            showFraction
            variant="auto"
          />
        </div>
      </div>

      {/* Card 5: Lịch tuần này */}
      <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] animate-fade-in stagger-5 bg-white border border-warm-200 shadow-card">
        <CalendarDays className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
        <p className="text-sm font-semibold mb-2 text-warm-600">Lịch tuần này</p>
        <p className="text-2xl font-bold tracking-tight text-warm-900">
          <span className="text-sm font-medium text-warm-500">{scheduleLabel}</span>
        </p>
      </div>

      {/* Card 6: Đi muộn tháng này */}
      <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] animate-fade-in stagger-6 bg-white border border-warm-200 shadow-card">
        <AlertTriangle className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
        <p className="text-sm font-semibold mb-2 text-warm-600">Đi muộn tháng này</p>
        <p className="text-3xl font-bold tracking-tight text-warm-900">
          <AnimatedCounter value={stats.lateCount} className="font-mono" />
          <span className="text-sm font-medium ml-1 text-warm-500">lần</span>
        </p>
      </div>

      {/* Card 7: Quỹ phạt */}
      <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] animate-fade-in stagger-7 bg-white border border-warm-200 shadow-card">
        <Banknote className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
        <p className="text-sm font-semibold mb-2 text-warm-600">Quỹ phạt</p>
        <p className="text-2xl font-bold tracking-tight text-warm-900">
          <AnimatedCounter value={stats.penaltyFund} format="currency" className="font-mono" />
          <span className="text-sm font-medium ml-0.5 text-warm-500">đ</span>
        </p>
      </div>

      {/* Card 8: NV gương mẫu */}
      <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01] animate-fade-in stagger-8 bg-white border border-warm-200 shadow-card">
        <Star className="absolute -bottom-3 -right-3 h-20 w-20 text-warm-200/60 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
        <p className="text-sm font-semibold mb-2 text-warm-600">NV gương mẫu</p>
        <p className="text-lg font-bold tracking-tight text-warm-900">
          {stats.topExemplary ? (
            <>
              {stats.topExemplary}
              <span className="text-sm font-medium ml-1 text-gold-600 inline-flex items-center gap-0.5">({stats.topExemplaryPoints}<Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />)</span>
            </>
          ) : (
            <span className="text-sm text-warm-500">Chưa có</span>
          )}
        </p>
      </div>
    </div>
  );
}
