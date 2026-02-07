"use client";

import { Badge } from "@/components/ui/badge";
import {
  CalendarPlus,
  AlarmClock,
  Lock,
  CalendarCheck,
  MessageCircle,
  AlertTriangle,
  ShieldAlert,
  BarChart3,
  Wallet,
  Trophy,
  PartyPopper,
  Megaphone,
  Check,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  status: string;
  channel?: string;
  createdAt: string;
  employee?: { name: string; employeeCode: string };
}

const TYPE_CONFIG: Record<string, { icon: LucideIcon; bg: string; color: string }> = {
  REGISTRATION_OPEN: { icon: CalendarPlus, bg: "bg-blue-50", color: "text-blue-600" },
  REGISTRATION_REMIND: { icon: AlarmClock, bg: "bg-amber-50", color: "text-amber-600" },
  REGISTRATION_LOCKED: { icon: Lock, bg: "bg-warm-100", color: "text-warm-600" },
  SCHEDULE_APPROVED: { icon: CalendarCheck, bg: "bg-evergreen-50", color: "text-evergreen-600" },
  LATE_REMINDER: { icon: MessageCircle, bg: "bg-amber-50", color: "text-amber-600" },
  LATE_WARNING: { icon: AlertTriangle, bg: "bg-orange-50", color: "text-orange-600" },
  LATE_PENALTY: { icon: ShieldAlert, bg: "bg-red-50", color: "text-red-600" },
  MONTHLY_SUMMARY: { icon: BarChart3, bg: "bg-blue-50", color: "text-blue-600" },
  PAYROLL_CONFIRMED: { icon: Wallet, bg: "bg-evergreen-50", color: "text-evergreen-600" },
  EXEMPLARY_AWARD: { icon: Trophy, bg: "bg-gold-50", color: "text-gold-600" },
  FUND_TOP_CONTRIBUTOR: { icon: PartyPopper, bg: "bg-purple-50", color: "text-purple-600" },
};

const DEFAULT_CONFIG = { icon: Megaphone, bg: "bg-warm-100", color: "text-warm-600" };

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Vừa xong";
  if (diffMins < 60) return `${diffMins} phút trước`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;
  const diffWeeks = Math.floor(diffDays / 7);
  return `${diffWeeks} tuần trước`;
}

export function NotificationItem({
  notification,
  compact = false,
}: {
  notification: Notification;
  compact?: boolean;
}) {
  const cfg = TYPE_CONFIG[notification.type] || DEFAULT_CONFIG;
  const Icon = cfg.icon;

  if (compact) {
    return (
      <div className="flex items-start gap-3 px-4 py-3 hover:bg-warm-50 border-b last:border-0">
        <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", cfg.bg)}>
          <Icon className={cn("h-4 w-4", cfg.color)} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-warm-900 truncate">
            {notification.title}
          </p>
          <p className="text-xs text-warm-500 mt-0.5">
            {timeAgo(notification.createdAt)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3.5">
      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", cfg.bg)}>
        <Icon className={cn("h-5 w-5", cfg.color)} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-warm-900">
            {notification.title}
          </p>
          {notification.status === "FAILED" && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-red-50 text-red-600 border-red-200">
              Lỗi
            </Badge>
          )}
          {notification.status === "SENT" && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-evergreen-50 text-evergreen-600 border-evergreen-200 gap-0.5">
              <Check className="h-2.5 w-2.5" /> Đã gửi
            </Badge>
          )}
        </div>
        <p className="text-sm text-warm-600 mt-1 whitespace-pre-line line-clamp-2 leading-relaxed">
          {notification.message}
        </p>
        <div className="flex items-center gap-3 mt-2 text-xs text-warm-400">
          <span>{timeAgo(notification.createdAt)}</span>
          {notification.channel && (
            <span className="flex items-center gap-1">
              <span className="h-1 w-1 rounded-full bg-warm-300" />
              {notification.channel === "BOTH"
                ? "Zalo + Email"
                : notification.channel}
            </span>
          )}
          {notification.employee && (
            <span className="flex items-center gap-1">
              <span className="h-1 w-1 rounded-full bg-warm-300" />
              {notification.employee.name}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
