"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  KeyRound,
  Plus,
  Shield,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createUserAction,
  resetUserPasswordAction,
  toggleUserActiveAction,
  updateUserRoleAction,
} from "@/app/actions/users";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE_PERMISSION_MATRIX } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/utils/format";
import {
  createUserFormSchema,
  resetPasswordFormSchema,
  type CreateUserFormValues,
  type ResetPasswordFormValues,
} from "@/lib/validations/workshop";
import { USER_ROLE_META, type AppUser, type UserRole } from "@/types/domain";

interface UsersClientProps {
  users: AppUser[];
  currentUserId: string;
}

export function UsersClient({ users, currentUserId }: UsersClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<AppUser | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    mode: "onBlur",
    defaultValues: {
      username: "",
      full_name: "",
      role: "advisor",
      password: "",
      phone: "",
    },
  });

  const resetForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    mode: "onBlur",
    defaultValues: {
      new_password: "",
    },
  });

  const onCreateUser = (values: CreateUserFormValues) => {
    setCreateError(null);
    startTransition(async () => {
      const res = await createUserAction(values);
      if (!res.ok) {
        setCreateError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              createForm.setError(key as keyof CreateUserFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        toast.error(res.error);
        return;
      }

      setCreateOpen(false);
      createForm.reset({
        username: "",
        full_name: "",
        role: "advisor",
        password: "",
        phone: "",
      });
      toast.success(res.message ?? "Đã tạo tài khoản mới.");
      router.refresh();
    });
  };

  const handleRoleChange = (userId: string, nextRole: UserRole) => {
    startTransition(async () => {
      const res = await updateUserRoleAction(userId, nextRole);
      if (res.ok) {
        toast.success(res.message ?? "Đã đổi vai trò.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const handleToggleActive = (userId: string, nextActive: boolean) => {
    startTransition(async () => {
      const res = await toggleUserActiveAction(userId, nextActive);
      if (res.ok) {
        toast.success(res.message ?? "Đã cập nhật trạng thái tài khoản.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const onResetPassword = (values: ResetPasswordFormValues) => {
    if (!resetTarget) return;
    setResetError(null);
    startTransition(async () => {
      const res = await resetUserPasswordAction(resetTarget.id, values);
      if (!res.ok) {
        setResetError(res.error);
        toast.error(res.error);
        return;
      }

      setResetTarget(null);
      resetForm.reset({ new_password: "" });
      toast.success(res.message ?? "Đã đặt lại mật khẩu.");
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 sm:text-xl">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Quản lý Tài khoản &amp; Phân quyền Hệ thống
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Cấp tài khoản nhân sự, gán vai trò (Quản lý, Cố vấn dịch vụ, Kỹ thuật viên, Thu ngân) và kiểm tra ma trận phân quyền.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setCreateError(null);
            createForm.reset({
              username: "",
              full_name: "",
              role: "advisor",
              password: "",
              phone: "",
            });
            setCreateOpen(true);
          }}
          className="h-10 w-full shrink-0 sm:h-9 sm:w-auto"
        >
          <UserPlus className="h-4 w-4" />
          Thêm tài khoản
        </Button>
      </div>

      {/* Danh sách tài khoản */}
      <Card>
        <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
          <CardTitle className="text-sm sm:text-base">
            Danh sách tài khoản nhân sự ({users.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {users.map((u) => {
              const roleMeta = USER_ROLE_META[u.role];
              const isSelf = u.id === currentUserId;
              return (
                <div
                  key={u.id}
                  className="rounded-lg border bg-slate-50/70 p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-primary">
                          @{u.username}
                        </span>
                        {isSelf ? (
                          <Badge variant="outline" className="text-[10px]">
                            Bạn
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {u.full_name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {u.phone ?? "Chưa có SĐT"} •{" "}
                        {u.last_login_at
                          ? `Đăng nhập: ${formatDateTime(u.last_login_at)}`
                          : "Chưa đăng nhập"}
                      </p>
                    </div>
                    <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
                  </div>

                  <div className="mt-3 space-y-2 border-t pt-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        Vai trò
                      </span>
                      <Select
                        disabled={isPending || isSelf}
                        value={u.role}
                        onValueChange={(v) =>
                          handleRoleChange(u.id, v as UserRole)
                        }
                      >
                        <SelectTrigger className="h-8 w-44 bg-white text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Quản lý xưởng</SelectItem>
                          <SelectItem value="advisor">
                            Cố vấn dịch vụ
                          </SelectItem>
                          <SelectItem value="technician">
                            Kỹ thuật viên
                          </SelectItem>
                          <SelectItem value="cashier">
                            Thu ngân / Kế toán
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={u.is_active}
                          disabled={isPending || isSelf}
                          onCheckedChange={(checked) =>
                            handleToggleActive(u.id, checked)
                          }
                        />
                        <span>{u.is_active ? "Đang hoạt động" : "Tạm khóa"}</span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setResetError(null);
                          resetForm.reset({ new_password: "" });
                          setResetTarget(u);
                        }}
                        className="h-8 bg-white text-[11px]"
                      >
                        <KeyRound className="h-3 w-3" />
                        Đổi mật khẩu
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tài khoản</TableHead>
                  <TableHead>Họ tên &amp; Liên hệ</TableHead>
                  <TableHead>Vai trò phân quyền</TableHead>
                  <TableHead className="text-center">Trạng thái</TableHead>
                  <TableHead>Đăng nhập gần nhất</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-primary">
                            @{u.username}
                          </span>
                          {isSelf ? (
                            <Badge variant="outline" className="text-[10px]">
                              Đang dùng
                            </Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs font-semibold text-slate-900">
                          {u.full_name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {u.phone ?? "—"}
                        </p>
                      </TableCell>
                      <TableCell className="w-52">
                        <Select
                          disabled={isPending || isSelf}
                          value={u.role}
                          onValueChange={(v) =>
                            handleRoleChange(u.id, v as UserRole)
                          }
                        >
                          <SelectTrigger className="h-8 bg-white text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">
                              Quản lý xưởng
                            </SelectItem>
                            <SelectItem value="advisor">
                              Cố vấn dịch vụ
                            </SelectItem>
                            <SelectItem value="technician">
                              Kỹ thuật viên
                            </SelectItem>
                            <SelectItem value="cashier">
                              Thu ngân / Kế toán
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center">
                        <div className="inline-flex items-center gap-2">
                          <Switch
                            checked={u.is_active}
                            disabled={isPending || isSelf}
                            onCheckedChange={(checked) =>
                              handleToggleActive(u.id, checked)
                            }
                            aria-label={`Khóa hoặc mở tài khoản ${u.username}`}
                          />
                          <Badge
                            variant={u.is_active ? "success" : "secondary"}
                            className="text-[11px]"
                          >
                            {u.is_active ? "Hoạt động" : "Đã khóa"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-slate-600">
                        {u.last_login_at
                          ? formatDateTime(u.last_login_at)
                          : "Chưa đăng nhập"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setResetError(null);
                            resetForm.reset({ new_password: "" });
                            setResetTarget(u);
                          }}
                          className="h-8 text-xs"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Đặt lại mật khẩu
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Ma trận Phân quyền chi tiết */}
      <Card>
        <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Shield className="h-4 w-4 text-primary" />
            Bảng phân quyền chức năng theo vai trò
          </CardTitle>
          <CardDescription>
            Đối chiếu phạm vi xem và quyền thao tác tương ứng cho từng nhóm người dùng tại xưởng ô tô.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Chức năng / Nghiệp vụ</TableHead>
                  <TableHead>Quản lý xưởng</TableHead>
                  <TableHead>Cố vấn dịch vụ</TableHead>
                  <TableHead>Kỹ thuật viên</TableHead>
                  <TableHead>Thu ngân / Kế toán</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ROLE_PERMISSION_MATRIX.map((row) => (
                  <TableRow key={row.module}>
                    <TableCell className="font-semibold text-slate-900">
                      {row.module}
                    </TableCell>
                    <TableCell className="text-xs text-blue-700">
                      {row.admin}
                    </TableCell>
                    <TableCell className="text-xs text-emerald-700">
                      {row.advisor}
                    </TableCell>
                    <TableCell className="text-xs text-amber-700">
                      {row.technician}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">
                      {row.cashier}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Thêm tài khoản mới */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Tạo tài khoản nhân sự mới</DialogTitle>
            <DialogDescription>
              Cấp tên đăng nhập, mật khẩu ban đầu và gán vai trò tương ứng.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={createForm.handleSubmit(onCreateUser)}
            className="space-y-4"
          >
            {createError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {createError}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cu_username">
                  Tên đăng nhập <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cu_username"
                  placeholder="VD: covan2"
                  {...createForm.register("username")}
                />
                {createForm.formState.errors.username ? (
                  <p className="text-xs text-red-600">
                    {createForm.formState.errors.username.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cu_fullname">
                  Họ và tên <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cu_fullname"
                  placeholder="VD: Đỗ Minh Khang"
                  {...createForm.register("full_name")}
                />
                {createForm.formState.errors.full_name ? (
                  <p className="text-xs text-red-600">
                    {createForm.formState.errors.full_name.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Vai trò</Label>
                <Controller
                  control={createForm.control}
                  name="role"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Quản lý xưởng</SelectItem>
                        <SelectItem value="advisor">Cố vấn dịch vụ</SelectItem>
                        <SelectItem value="technician">
                          Kỹ thuật viên
                        </SelectItem>
                        <SelectItem value="cashier">
                          Thu ngân / Kế toán
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cu_phone">Số điện thoại</Label>
                <Input
                  id="cu_phone"
                  placeholder="090..."
                  {...createForm.register("phone")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cu_password">
                Mật khẩu ban đầu <span className="text-red-500">*</span>
              </Label>
              <Input
                id="cu_password"
                type="password"
                placeholder="Tối thiểu 6 ký tự"
                {...createForm.register("password")}
              />
              {createForm.formState.errors.password ? (
                <p className="text-xs text-red-600">
                  {createForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isPending}>
                <Plus className="h-4 w-4" />
                {isPending ? "Đang tạo..." : "Tạo tài khoản"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Đặt lại mật khẩu */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => {
          if (!open) setResetTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Đặt lại mật khẩu</DialogTitle>
            <DialogDescription>
              Đặt mật khẩu mới cho tài khoản{" "}
              <strong className="text-slate-800">
                @{resetTarget?.username} ({resetTarget?.full_name})
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={resetForm.handleSubmit(onResetPassword)}
            className="space-y-4"
          >
            {resetError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {resetError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="reset_pw">
                Mật khẩu mới <span className="text-red-500">*</span>
              </Label>
              <Input
                id="reset_pw"
                type="password"
                placeholder="Tối thiểu 6 ký tự"
                {...resetForm.register("new_password")}
              />
              {resetForm.formState.errors.new_password ? (
                <p className="text-xs text-red-600">
                  {resetForm.formState.errors.new_password.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetTarget(null)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Đang lưu..." : "Lưu mật khẩu mới"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
