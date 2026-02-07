/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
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
  Menu,
  Brain,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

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

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden text-warm-700">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[280px] p-0 bg-white border-r border-warm-200">
        <SheetHeader className="h-16 flex flex-row items-center gap-3 px-5 border-b border-warm-200">
          <img src="/logo.jpg" alt="Latafe" className="h-9 w-9 rounded-xl object-cover" />
          <SheetTitle className="text-xl font-bold text-warm-900">Latafe</SheetTitle>
        </SheetHeader>

        <nav className="px-4 pt-6 pb-4">
          <p className="overline px-3 mb-3">MENU</p>
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = iconMap[item.icon];
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-all duration-200",
                    active
                      ? "bg-evergreen-50 text-evergreen-800 font-semibold"
                      : "text-warm-700 hover:bg-warm-100 hover:text-warm-900"
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[4px] h-6 rounded-r-full bg-evergreen-700" />
                  )}
                  {Icon && (
                    <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-evergreen-700" : "text-warm-500")} />
                  )}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <p className="overline px-3 mt-8 mb-3">CHUNG</p>
          <Link
            href={SETTINGS_NAV.href}
            onClick={() => setOpen(false)}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-all duration-200",
              isActive(SETTINGS_NAV.href)
                ? "bg-evergreen-50 text-evergreen-800 font-semibold"
                : "text-warm-700 hover:bg-warm-100 hover:text-warm-900"
            )}
          >
            {isActive(SETTINGS_NAV.href) && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[4px] h-6 rounded-r-full bg-evergreen-700" />
            )}
            <Settings className={cn("h-[18px] w-[18px] shrink-0", isActive(SETTINGS_NAV.href) ? "text-evergreen-700" : "text-warm-500")} />
            <span>{SETTINGS_NAV.label}</span>
          </Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
