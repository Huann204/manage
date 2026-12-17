import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth/session";
import { USER_ROLE_META } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function ForbiddenPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const [{ from }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const roleMeta = user ? USER_ROLE_META[user.role] : null;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-10">
      <Card className="w-full border-red-200 bg-white">
        <CardContent className="flex flex-col items-center p-6 text-center sm:p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 sm:text-xl">
            Bạn không có quyền truy cập chức năng này
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
            {from ? (
              <>
                Đường dẫn{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                  {from}
                </code>{" "}
                không nằm trong phạm vi quyền hạn của tài khoản hiện tại.
              </>
            ) : (
              "Tài khoản hiện tại không được phân quyền thao tác trên màn hình này."
            )}
          </p>

          {user && roleMeta ? (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-lg border bg-slate-50 px-3.5 py-2 text-xs">
              <span className="text-slate-600">Đang đăng nhập:</span>
              <strong className="text-slate-900">{user.full_name}</strong>
              <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Button asChild>
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                Về Bảng điều khiển
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
