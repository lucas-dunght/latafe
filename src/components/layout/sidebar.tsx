/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, SETTINGS_NAV } from "@/lib/constants";
import {
  LayoutDashboard,
  Users,
  CalendarPlus,
  CalendarDays,
  Clock,
  AlertTriangle,
  Wallet,
  BarChart3,
  Bell,
  Settings,
  ChevronLeft,
  Brain,
} from "lucide-react";
import { useState } from "react";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Users,
  CalendarPlus,
  CalendarDays,
  Clock,
  AlertTriangle,
  Wallet,
  BarChart3,
  Bell,
  Settings,
  Brain,
};

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col relative overflow-hidden transition-all duration-300",
        collapsed ? "w-[56px]" : "w-[260px]"
      )}
      style={{ background: "#1E3D2A" }}
    >

      {/* Logo + Collapse toggle */}
      <div className={cn(
        "relative z-10 flex h-16 items-center border-b border-white/10",
        collapsed ? "justify-center px-1" : "justify-between px-5"
      )}>
        {collapsed ? (
          <button
            className="flex items-center justify-center rounded-full p-1 hover:bg-white/10 transition-colors"
            onClick={() => setCollapsed(false)}
            title="Mở rộng sidebar"
          >
            <img src="/logo.jpg" alt="Latafe" className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-white/20" />
          </button>
        ) : (
          <>
            <Link href="/" className="flex items-center gap-3">
              <img src="/logo.jpg" alt="Latafe" className="h-9 w-9 shrink-0 rounded-xl object-cover ring-2 ring-white/20" />
              <span className="text-xl font-bold text-white tracking-tight">Latafe</span>
            </Link>
            <button
              className="flex items-center justify-center rounded-lg p-1.5 text-white/40 hover:bg-white/10 hover:text-white/80 transition-colors"
              onClick={() => setCollapsed(true)}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* MENU section */}
      <nav className={cn(
        "relative z-10 flex-1 pt-6 pb-4 overflow-y-auto",
        collapsed ? "px-1.5" : "px-3"
      )}>
        {!collapsed && (
          <p className="px-3 mb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-white/40">MENU</p>
        )}
        <div className={cn(collapsed ? "flex flex-col items-center gap-1" : "space-y-0.5")}>
          {NAV_ITEMS.map((item) => {
            const Icon = iconMap[item.icon];
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center font-medium transition-all duration-200",
                  collapsed
                    ? cn(
                        "h-10 w-10 justify-center rounded-full",
                        active
                          ? "bg-white/15 text-white"
                          : "text-white/50 hover:bg-white/10 hover:text-white"
                      )
                    : cn(
                        "icon-hover-bounce gap-3 rounded-xl px-3 py-2.5 text-[14px]",
                        active
                          ? "bg-white/15 text-white font-semibold backdrop-blur-sm"
                          : "text-white/70 hover:bg-white/8 hover:text-white"
                      )
                )}
                title={collapsed ? item.label : undefined}
              >
                {/* Active bar - expanded only */}
                {active && !collapsed && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-gold-400 animate-scale-in" />
                )}
                {Icon && (
                  <Icon
                    className={cn(
                      "shrink-0 transition-colors duration-200",
                      collapsed ? "h-[20px] w-[20px]" : "h-[18px] w-[18px]",
                      active ? "text-gold-400" : "text-white/50 group-hover:text-white/80"
                    )}
                  />
                )}
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </div>

        {/* GENERAL section */}
        {!collapsed && (
          <p className="px-3 mt-8 mb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-white/40">CHUNG</p>
        )}
        {collapsed && <div className="mt-4" />}
        <div className={cn(collapsed && "flex justify-center")}>
          <Link
            href={SETTINGS_NAV.href}
            className={cn(
              "group relative flex items-center font-medium transition-all duration-200",
              collapsed
                ? cn(
                    "h-10 w-10 justify-center rounded-full",
                    isActive(SETTINGS_NAV.href)
                      ? "bg-white/15 text-white"
                      : "text-white/50 hover:bg-white/10 hover:text-white"
                  )
                : cn(
                    "icon-hover-bounce gap-3 rounded-xl px-3 py-2.5 text-[14px]",
                    isActive(SETTINGS_NAV.href)
                      ? "bg-white/15 text-white font-semibold backdrop-blur-sm"
                      : "text-white/70 hover:bg-white/8 hover:text-white"
                  )
            )}
            title={collapsed ? SETTINGS_NAV.label : undefined}
          >
            {isActive(SETTINGS_NAV.href) && !collapsed && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-gold-400 animate-scale-in" />
            )}
            <Settings
              className={cn(
                "shrink-0 transition-colors duration-200",
                collapsed ? "h-[20px] w-[20px]" : "h-[18px] w-[18px]",
                isActive(SETTINGS_NAV.href) ? "text-gold-400" : "text-white/50 group-hover:text-white/80"
              )}
            />
            {!collapsed && <span>{SETTINGS_NAV.label}</span>}
          </Link>
        </div>
      </nav>

      {/* Footer branding */}
      {!collapsed && (
        <div className="relative z-10 px-5 pb-4">
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-white/20">
            POWERED BY VIBECODE KIT
          </p>
        </div>
      )}
    </aside>
  );
}
