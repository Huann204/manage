import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginClient } from "@/components/auth/LoginClient";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Đang tải màn hình đăng nhập...
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
