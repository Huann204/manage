"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { canAccessRoute } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";
import type { AppUser } from "@/types/domain";

const CANDIDATE_TABS = [
  { label: "Tổng quan", href: "/", icon: LayoutDashboard },
  { label: "Tiếp nhận", href: "/receptions", icon: ClipboardCheck },
  { label: "Lệnh sửa", href: "/work-orders", icon: ClipboardList },
  { label: "Báo giá", href: "/quotations", icon: FileSpreadsheet },
  { label: "Tài chính", href: "/finance", icon: Wallet },
  { label: "Lịch hẹn", href: "/appointments", icon: CalendarClock },
  { label: "Khách", href: "/customers", icon: Users },
  { label: "Tài khoản", href: "/users", icon: ShieldCheck },
];

const GRID_COLS_CLASS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
};

export function MobileBottomNav({ user }: { user: AppUser }) {
  const pathname = usePathname();
  const visibleTabs = CANDIDATE_TABS.filter((tab) =>
    canAccessRoute(user.role, tab.href)
  ).slice(0, 5);

  const gridClass = GRID_COLS_CLASS[visibleTabs.length] ?? "grid-cols-4";

  return (
    <nav
      aria-label="Điều hướng nhanh trên điện thoại"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 shadow-[0_-2px_10px_rgba(15,23,42,0.06)] backdrop-blur lg:hidden"
    >
      <div className={cn("grid", gridClass)}>
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            tab.href === "/"
              ? pathname === "/"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors",
                isActive
                  ? "text-primary"
                  : "text-slate-500 active:bg-slate-100"
              )}
            >
              {isActive ? (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
              ) : null}
              <Icon
                className={cn(
                  "h-5 w-5",
                  isActive ? "text-primary" : "text-slate-400"
                )}
              />
              <span className="truncate">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
