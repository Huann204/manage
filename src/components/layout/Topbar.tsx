"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Cloud, Database, Info, Menu, RotateCcw, X } from "lucide-react";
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

const MOBILE_LINKS = [
  { label: "Tổng quan", href: "/" },
  { label: "Khách hàng", href: "/customers" },
  { label: "Phương tiện", href: "/vehicles" },
  { label: "Dịch vụ", href: "/catalog/services" },
  { label: "Phụ tùng", href: "/catalog/parts" },
];

export function Topbar({ mode }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showEnvGuide, setShowEnvGuide] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden"
              aria-label="Mở menu điều hướng"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </Button>

            <div>
              <h1 className="text-sm font-semibold text-slate-900 sm:text-base">
                Hệ thống Quản lý Xưởng Sửa chữa &amp; Bảo dưỡng Ô tô
              </h1>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Quản lý tập trung hồ sơ khách, xe và đơn giá dịch vụ – phụ tùng
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {mode === "supabase" ? (
              <Badge variant="success">
                <Cloud className="h-3.5 w-3.5" />
                Supabase Cloud
              </Badge>
            ) : (
              <>
                <Badge variant="warning">
                  <Database className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Chế độ</span> Demo cục bộ
                </Badge>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetDemo}
                  disabled={isPending}
                  title="Đưa dữ liệu trong .local-db/store.json về trạng thái mẫu ban đầu"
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
                  className="bg-blue-50 text-blue-700 hover:bg-blue-100"
                >
                  <Info className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Kết nối Supabase</span>
                </Button>
              </>
            )}
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t bg-white px-4 py-2 lg:hidden">
            <div className="flex flex-wrap gap-2">
              {MOBILE_LINKS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-slate-100 text-slate-700"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}
      </header>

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
