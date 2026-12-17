"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Car, Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { loginAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  loginFormSchema,
  type LoginFormValues,
} from "@/lib/validations/workshop";

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const nextPath = searchParams.get("next");
  const redirectTarget =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/";

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    mode: "onBlur",
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const performLogin = (values: LoginFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = await loginAction(values);
      if (!res.ok) {
        setServerError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "Đăng nhập thành công.");
      router.push(redirectTarget);
      router.refresh();
    });
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
      {/* Nền lưới mảnh & ánh sáng dịu phía trên */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[640px] -translate-x-1/2 rounded-full bg-blue-600/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(226, 232, 240, 0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(226, 232, 240, 0.7) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative z-10 w-full max-w-[420px] space-y-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-8">
          {/* Thương hiệu */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold leading-tight tracking-tight text-slate-900">
                AutoCare DMS
              </p>
              <p className="text-xs text-slate-500">Quản lý Xưởng Ô tô</p>
            </div>
          </div>

          <div className="mt-7 space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Đăng nhập
            </h1>
            <p className="text-sm text-slate-500">
              Sử dụng tài khoản nhân sự được cấp để tiếp tục.
            </p>
          </div>

          <form
            onSubmit={form.handleSubmit(performLogin)}
            className="mt-6 space-y-4"
          >
            {serverError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label
                htmlFor="login_username"
                className="text-xs font-medium text-slate-700"
              >
                Tên đăng nhập
              </Label>
              <Input
                id="login_username"
                autoComplete="username"
                placeholder="Nhập tên đăng nhập"
                className="h-11 rounded-lg border-slate-200 bg-white focus-visible:border-blue-600"
                {...form.register("username")}
              />
              {form.formState.errors.username ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.username.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="login_password"
                className="text-xs font-medium text-slate-700"
              >
                Mật khẩu
              </Label>
              <div className="relative">
                <Input
                  id="login_password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  className="h-11 rounded-lg border-slate-200 bg-white pr-10 focus-visible:border-blue-600"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition-colors hover:text-slate-700"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.password ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={isPending}
              className="mt-2 h-11 w-full rounded-lg bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
            >
              {isPending ? "Đang xác thực..." : "Đăng nhập"}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-400">
          © AutoCare DMS • Hệ thống quản lý xưởng sửa chữa ô tô
        </p>
      </div>
    </div>
  );
}
