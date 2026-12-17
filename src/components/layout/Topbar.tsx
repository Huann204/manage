"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  Car,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Cog,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { logoutAction } from "@/app/actions/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { canAccessRoute } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";
import { USER_ROLE_META, type AppUser } from "@/types/domain";

interface TopbarProps {
  user: AppUser;
}

const DRAWER_LINKS = [
  { label: "Bảng điều khiển", href: "/", icon: LayoutDashboard },
  { label: "Đặt lịch hẹn", href: "/appointments", icon: CalendarClock },
  { label: "Tiếp nhận & Kiểm tra", href: "/receptions", icon: ClipboardCheck },
  { label: "Báo giá & Duyệt giá", href: "/quotations", icon: FileSpreadsheet },
  { label: "Lệnh sửa chữa & QC", href: "/work-orders", icon: ClipboardList },
  { label: "Thu chi & Công nợ", href: "/finance", icon: Wallet },
  { label: "Khách hàng", href: "/customers", icon: Users },
  { label: "Phương tiện (Xe)", href: "/vehicles", icon: Car },
  { label: "Dịch vụ & Tiền công", href: "/catalog/services", icon: Wrench },
  { label: "Danh mục Phụ tùng", href: "/catalog/parts", icon: Cog },
  { label: "Tài khoản & Phân quyền", href: "/users", icon: ShieldCheck },
];

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0][0] ?? "";
  const last = parts[parts.length - 1][0] ?? "";
  return `${first}${last}`.toUpperCase();
}

export function Topbar({ user }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const roleMeta = USER_ROLE_META[user.role];
  const initials = getInitials(user.full_name);
  const visibleDrawerLinks = DRAWER_LINKS.filter((item) =>
    canAccessRoute(user.role, item.href)
  );

  useEffect(() => {
    if (!userMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [userMenuOpen]);

  const handleLogout = () => {
    startTransition(async () => {
      await logoutAction();
      setUserMenuOpen(false);
      setMobileDrawerOpen(false);
      toast.success("Đã đăng xuất khỏi hệ thống.");
      router.push("/login");
      router.refresh();
    });
  };

  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileDrawerOpen(true)}
              className="shrink-0 lg:hidden"
              aria-label="Mở danh mục chức năng"
            >
              <Menu className="h-4 w-4" />
            </Button>

            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:hidden">
              <Car className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 sm:hidden">
                AutoCare DMS
              </h1>
              <h1 className="hidden truncate text-base font-semibold text-slate-900 sm:block">
                Hệ thống Quản lý Xưởng Sửa chữa &amp; Bảo dưỡng Ô tô
              </h1>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                Quản lý tập trung hồ sơ khách, xe, quy trình xưởng &amp; tài chính
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center">
            {/* User Account Menu (Avatar + Dropdown) */}
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-full px-1.5 py-1 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 sm:rounded-xl sm:px-2"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold tracking-tight text-white shadow-sm">
                  {initials}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-tight text-slate-900">
                    {user.full_name}
                  </p>
                  <p className="text-[11px] leading-tight text-slate-500">
                    {roleMeta.label}
                  </p>
                </div>
                <ChevronDown
                  className={cn(
                    "hidden h-3.5 w-3.5 text-slate-400 transition-transform duration-150 sm:block",
                    userMenuOpen && "rotate-180 text-slate-700"
                  )}
                />
              </button>

              {userMenuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  <div className="flex items-center gap-2.5 px-2.5 py-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {user.full_name}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-slate-500">
                          @{user.username}
                        </span>
                        <Badge
                          variant={roleMeta.variant}
                          className="px-1.5 py-0 text-[10px]"
                        >
                          {roleMeta.shortLabel}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="my-1 border-t border-slate-100" />

                  {user.role === "admin" ? (
                    <Link
                      href="/users"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <ShieldCheck className="h-4 w-4 text-slate-500" />
                      <span>Quản lý Tài khoản &amp; Phân quyền</span>
                    </Link>
                  ) : null}

                  <button
                    type="button"
                    role="menuitem"
                    disabled={isPending}
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{isPending ? "Đang đăng xuất..." : "Đăng xuất"}</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {/* Ngăn kéo điều hướng cho điện thoại / tablet */}
      {mobileDrawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Car className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    AutoCare DMS
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {user.full_name} • {roleMeta.shortLabel}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Đóng menu"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-3">
              <div>
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Chức năng theo quyền ({roleMeta.shortLabel})
                </p>
                <ul className="space-y-1">
                  {visibleDrawerLinks.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setMobileDrawerOpen(false)}
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                            active
                              ? "bg-blue-50 text-blue-700"
                              : "text-slate-700 hover:bg-slate-100"
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              active ? "text-blue-600" : "text-slate-400"
                            )}
                          />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div className="border-t p-3">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={handleLogout}
                className="w-full justify-center text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất / Đổi tài khoản
              </Button>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
