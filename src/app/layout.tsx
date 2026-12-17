import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { getDataMode } from "@/lib/supabase/config";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoCare DMS | Quản lý Xưởng Sửa chữa & Bảo dưỡng Ô tô",
  description:
    "Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô: Khách hàng, Phương tiện, Danh mục Dịch vụ & Phụ tùng.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const mode = getDataMode();

  return (
    <html lang="vi">
      <body className="font-sans antialiased">
        <div className="flex min-h-screen bg-background">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar mode={mode} />
            <main className="flex-1 p-3 pb-24 sm:p-6 lg:pb-6">{children}</main>
          </div>
        </div>
        <MobileBottomNav />
        <Toaster richColors position="top-center" closeButton />
      </body>
    </html>
  );
}
