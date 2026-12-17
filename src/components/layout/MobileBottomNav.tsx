"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutDashboard,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const BOTTOM_TABS = [
  { label: "Tổng quan", href: "/", icon: LayoutDashboard },
  { label: "Lịch hẹn", href: "/appointments", icon: CalendarClock },
  { label: "Tiếp nhận", href: "/receptions", icon: ClipboardCheck },
  { label: "Báo giá", href: "/quotations", icon: FileSpreadsheet },
  { label: "Khách", href: "/customers", icon: Users },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Điều hướng nhanh trên điện thoại"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 shadow-[0_-2px_10px_rgba(15,23,42,0.06)] backdrop-blur lg:hidden"
    >
      <div className="grid grid-cols-5">
        {BOTTOM_TABS.map((tab) => {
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
