import type { Metadata } from "next";
import { Toaster } from "sonner";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { getDataMode } from "@/lib/supabase/config";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoCare DMS | Quản lý Xưởng Sửa chữa & Bảo dưỡng Ô tô",
  description:
    "Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô: Khách hàng, Phương tiện, Danh mục Dịch vụ & Phụ tùng.",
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
            <main className="flex-1 p-4 sm:p-6">{children}</main>
          </div>
        </div>
        <Toaster richColors position="top-right" closeButton />
      </body>
    </html>
  );
}
