"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  Car,
  ClipboardCheck,
  ClipboardList,
  Cog,
  FileSpreadsheet,
  LayoutDashboard,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { canAccessRoute } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";
import { USER_ROLE_META, type AppUser } from "@/types/domain";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Tổng quan",
    items: [
      {
        label: "Bảng điều khiển",
        href: "/",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Quy trình Xưởng",
    items: [
      {
        label: "Đặt lịch hẹn",
        href: "/appointments",
        icon: CalendarClock,
      },
      {
        label: "Tiếp nhận & Kiểm tra",
        href: "/receptions",
        icon: ClipboardCheck,
      },
      {
        label: "Báo giá & Duyệt giá",
        href: "/quotations",
        icon: FileSpreadsheet,
      },
      {
        label: "Lệnh sửa chữa & QC",
        href: "/work-orders",
        icon: ClipboardList,
      },
    ],
  },
  {
    title: "Khách & Xe",
    items: [
      {
        label: "Khách hàng",
        href: "/customers",
        icon: Users,
      },
      {
        label: "Phương tiện",
        href: "/vehicles",
        icon: Car,
      },
    ],
  },
  {
    title: "Tài chính",
    items: [
      {
        label: "Thu chi & Công nợ",
        href: "/finance",
        icon: Wallet,
      },
    ],
  },
  {
    title: "Danh mục Báo giá",
    items: [
      {
        label: "Dịch vụ & Tiền công",
        href: "/catalog/services",
        icon: Wrench,
      },
      {
        label: "Danh mục Phụ tùng",
        href: "/catalog/parts",
        icon: Cog,
      },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      {
        label: "Tài khoản & Phân quyền",
        href: "/users",
        icon: ShieldCheck,
      },
    ],
  },
];

export function Sidebar({ user }: { user: AppUser }) {
  const pathname = usePathname();
  const roleMeta = USER_ROLE_META[user.role];

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canAccessRoute(user.role, item.href)),
  })).filter((group) => group.items.length > 0);

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
          <Car className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">
            AutoCare DMS
          </p>
          <p className="truncate text-xs text-slate-500">
            Quản lý xưởng ô tô
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.title}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive ? "text-blue-600" : "text-slate-400"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-3.5">
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white shadow-sm">
            {getInitials(user.full_name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-900">
              {user.full_name}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="truncate text-[11px] text-slate-500">
                {roleMeta.label}
              </span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
