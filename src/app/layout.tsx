import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentUser } from "@/lib/auth/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoCare DMS | Quản lý Xưởng Sửa chữa & Bảo dưỡng Ô tô",
  description:
    "Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô: Đặt lịch, Tiếp nhận, Báo giá, Lệnh sửa, QC, Thanh toán & Công nợ.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html lang="vi">
      <body className="font-sans antialiased">
        <AppShell user={user}>{children}</AppShell>
        <Toaster richColors position="top-center" closeButton />
      </body>
    </html>
  );
}
