"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  Car,
  ClipboardCheck,
  ClipboardList,
  Cloud,
  Cog,
  Database,
  FileSpreadsheet,
  Info,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { resetDemoDataAction } from "@/app/actions/system";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { DataMode } from "@/types/domain";

interface TopbarProps {
  mode: DataMode;
}

const DRAWER_ACTIVE_LINKS = [
  { label: "Bảng điều khiển", href: "/", icon: LayoutDashboard },
  { label: "Đặt lịch hẹn", href: "/appointments", icon: CalendarClock },
  { label: "Tiếp nhận & Kiểm tra", href: "/receptions", icon: ClipboardCheck },
  { label: "Báo giá & Duyệt giá", href: "/quotations", icon: FileSpreadsheet },
  { label: "Khách hàng", href: "/customers", icon: Users },
  { label: "Phương tiện (Xe)", href: "/vehicles", icon: Car },
  { label: "Dịch vụ & Tiền công", href: "/catalog/services", icon: Wrench },
  { label: "Danh mục Phụ tùng", href: "/catalog/parts", icon: Cog },
];

const DRAWER_ROADMAP_LINKS = [
  { label: "Lệnh sửa chữa & QC", icon: ClipboardList, badge: "GĐ 3" },
  { label: "Thu chi & Công nợ", icon: Wallet, badge: "GĐ 3" },
];

export function Topbar({ mode }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showEnvGuide, setShowEnvGuide] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleResetDemo = () => {
    startTransition(async () => {
      const res = await resetDemoDataAction();
      if (res.ok) {
        toast.success(res.message ?? "Đã khôi phục dữ liệu mẫu.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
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
                Quản lý tập trung hồ sơ khách, xe và đơn giá dịch vụ – phụ tùng
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {mode === "supabase" ? (
              <Badge variant="success" className="px-2 py-0.5 sm:px-2.5">
                <Cloud className="h-3.5 w-3.5" />
                <span className="sm:hidden">Cloud</span>
                <span className="hidden sm:inline">Supabase Cloud</span>
              </Badge>
            ) : (
              <>
                <Badge variant="warning" className="px-2 py-0.5 sm:px-2.5">
                  <Database className="h-3.5 w-3.5" />
                  <span className="sm:hidden">Demo</span>
                  <span className="hidden sm:inline">Chế độ Demo cục bộ</span>
                </Badge>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetDemo}
                  disabled={isPending}
                  title="Đưa dữ liệu trong .local-db/store.json về trạng thái mẫu ban đầu"
                  className="px-2 sm:px-3"
                >
                  <RotateCcw
                    className={cn("h-3.5 w-3.5", isPending && "animate-spin")}
                  />
                  <span className="hidden md:inline">Khôi phục mẫu</span>
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowEnvGuide(true)}
                  className="bg-blue-50 px-2 text-blue-700 hover:bg-blue-100 sm:px-3"
                >
                  <Info className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Kết nối Supabase</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Ngăn kéo điều hướng đầy đủ cho điện thoại / tablet */}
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
                    Quản lý xưởng ô tô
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

            <div className="flex-1 space-y-5 overflow-y-auto p-3">
              <div>
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Chức năng hiện có
                </p>
                <ul className="space-y-1">
                  {DRAWER_ACTIVE_LINKS.map((item) => {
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

              <div>
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Lộ trình tiếp theo
                </p>
                <ul className="space-y-1">
                  {DRAWER_ROADMAP_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li
                        key={item.label}
                        className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400"
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          {item.badge}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      <Dialog open={showEnvGuide} onOpenChange={setShowEnvGuide}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hướng dẫn kết nối Supabase Cloud</DialogTitle>
            <DialogDescription>
              Hiện tại ứng dụng đang chạy bằng dữ liệu mẫu lưu tại{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5">
                .local-db/store.json
              </code>
              .
            </DialogDescription>
          </DialogHeader>

          <ol className="list-decimal space-y-2.5 pl-4 text-sm text-slate-700">
            <li>
              Mở SQL Editor trong Supabase Project và chạy lần lượt 2 file:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                supabase/migrations/001_foundation_schema.sql
              </code>{" "}
              và{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                supabase/seed.sql
              </code>
              .
            </li>
            <li>
              Tạo file{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                .env.local
              </code>{" "}
              ở thư mục gốc dự án dựa theo{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                .env.example
              </code>
              , điền{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              và{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
              </code>
              .
            </li>
            <li>
              Khởi động lại server Next.js, hệ thống sẽ tự động chuyển sang{" "}
              <strong>Supabase Cloud</strong>.
            </li>
          </ol>

          <DialogFooter>
            <Button type="button" onClick={() => setShowEnvGuide(false)}>
              Đã hiểu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
