"use client";

import { usePathname } from "next/navigation";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import type { AppUser } from "@/types/domain";

interface AppShellProps {
  user: AppUser | null;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();

  if (pathname === "/login" || !user) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="flex min-h-screen bg-background">
        <Sidebar user={user} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar user={user} />
          <main className="flex-1 p-3 pb-24 sm:p-6 lg:pb-6">{children}</main>
        </div>
      </div>
      <MobileBottomNav user={user} />
    </>
  );
}
