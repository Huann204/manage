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
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  disabled?: boolean;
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
    title: "Quy trình Xưởng (GĐ 2)",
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
    ],
  },
  {
    title: "Khách & Xe (GĐ 1)",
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
    title: "Danh mục Báo giá (GĐ 1)",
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
    title: "Lộ trình tiếp theo",
    items: [
      {
        label: "Lệnh sửa chữa & QC",
        href: "#roadmap-wo",
        icon: ClipboardList,
        badge: "GĐ 3",
        disabled: true,
      },
      {
        label: "Thu chi & Công nợ",
        href: "#roadmap-finance",
        icon: Wallet,
        badge: "GĐ 3",
        disabled: true,
      },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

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
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.title}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  !item.disabled &&
                  (item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`));

                if (item.disabled) {
                  return (
                    <li key={item.label}>
                      <div
                        className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400"
                        title="Phân hệ sẽ triển khai ở giai đoạn tiếp theo"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge ? (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                    </li>
                  );
                }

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

      <div className="border-t border-slate-200 p-4">
        <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Giai đoạn 2B đã sẵn sàng</p>
          <p className="mt-1 leading-relaxed text-slate-500">
            Lập báo giá chính/bổ sung, khách duyệt từng hạng mục và xuất phiếu Excel (.xlsx).
          </p>
        </div>
      </div>
    </aside>
  );
}
