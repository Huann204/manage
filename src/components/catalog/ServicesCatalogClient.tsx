"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Ban,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Wrench,
  X,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createServiceAction,
  toggleServiceActiveAction,
  updateServiceAction,
} from "@/app/actions/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCurrency } from "@/lib/utils/format";
import {
  serviceFormSchema,
  type ServiceFormValues,
} from "@/lib/validations/foundation";
import {
  SERVICE_CATEGORIES,
  type ServiceCatalogItem,
} from "@/types/domain";

interface ServicesCatalogClientProps {
  initialServices: ServiceCatalogItem[];
  canManage?: boolean;
}

const EMPTY_VALUES: ServiceFormValues = {
  service_code: "",
  name: "",
  category: SERVICE_CATEGORIES[0],
  description: "",
  standard_price: "0",
  is_active: true,
};

export function ServicesCatalogClient({
  initialServices,
  canManage = true,
}: ServicesCatalogClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">(
    "ALL"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceCatalogItem | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    mode: "onBlur",
    defaultValues: EMPTY_VALUES,
  });

  const q = search.trim().toLowerCase();
  const filtered = initialServices.filter((s) => {
    if (categoryFilter !== "ALL" && s.category !== categoryFilter) return false;
    if (statusFilter === "ACTIVE" && !s.is_active) return false;
    if (statusFilter === "INACTIVE" && s.is_active) return false;
    if (!q) return true;
    return (
      s.service_code.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    const nextNum = initialServices.length + 1;
    setEditing(null);
    setServerError(null);
    form.reset({
      ...EMPTY_VALUES,
      service_code: `DV-${String(nextNum).padStart(3, "0")}`,
    });
    setModalOpen(true);
  };

  const openEdit = (item: ServiceCatalogItem) => {
    setEditing(item);
    setServerError(null);
    form.reset({
      service_code: item.service_code,
      name: item.name,
      category: item.category,
      description: item.description,
      standard_price: String(item.standard_price),
      is_active: item.is_active,
    });
    setModalOpen(true);
  };

  const onSubmit = (values: ServiceFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = editing
        ? await updateServiceAction(editing.id, values)
        : await createServiceAction(values);

      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (key in EMPTY_VALUES && messages[0]) {
              form.setError(key as keyof ServiceFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        toast.error(res.error);
        return;
      }

      setModalOpen(false);
      toast.success(res.message ?? "Đã lưu thông tin dịch vụ.");
      router.refresh();
    });
  };

  const handleToggleActive = (item: ServiceCatalogItem) => {
    startTransition(async () => {
      const res = await toggleServiceActiveAction(item.id, !item.is_active);
      if (res.ok) {
        toast.success(res.message ?? "Đã cập nhật trạng thái.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Danh mục Dịch vụ &amp; Tiền công
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Quản lý tên dịch vụ, nội dung công việc và đơn giá chuẩn để thống nhất khi báo giá.
          </p>
        </div>

        {canManage ? (
          <Button
            type="button"
            onClick={openCreate}
            className="h-10 w-full sm:h-9 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Thêm dịch vụ
          </Button>
        ) : null}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã, tên dịch vụ hoặc nội dung..."
              className="pl-9 pr-9"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Xóa từ khóa"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="sm:w-52">
                <SelectValue placeholder="Nhóm dịch vụ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả nhóm DV</SelectItem>
                {SERVICE_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) =>
                setStatusFilter(v as "ALL" | "ACTIVE" | "INACTIVE")
              }
            >
              <SelectTrigger className="sm:w-44">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                <SelectItem value="ACTIVE">Đang áp dụng</SelectItem>
                <SelectItem value="INACTIVE">Ngừng sử dụng</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <Wrench className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Không có dịch vụ nào phù hợp bộ lọc
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Danh sách Thẻ cho điện thoại */}
          <div className="space-y-3 md:hidden">
            {filtered.map((item) => (
              <Card
                key={item.id}
                className={cn(!item.is_active && "bg-slate-50/70 opacity-80")}
              >
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {item.service_code}
                      </span>
                      {item.is_active ? (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Đang áp dụng
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <Ban className="h-3 w-3" />
                          Ngừng dùng
                        </Badge>
                      )}
                    </div>
                    <span className="text-sm font-bold text-primary">
                      {formatCurrency(item.standard_price)}
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {item.name}
                    </p>
                    <Badge variant="secondary" className="mt-1.5 rounded-md">
                      {item.category}
                    </Badge>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>

                  {canManage ? (
                    <div className="grid grid-cols-2 gap-2 border-t pt-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openEdit(item)}
                        className="h-9"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handleToggleActive(item)}
                        className={cn(
                          "h-9",
                          item.is_active
                            ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        )}
                      >
                        {item.is_active ? "Ngừng dùng" : "Kích hoạt"}
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Bảng đầy đủ cho tablet / desktop */}
          <Card className="hidden overflow-hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã DV</TableHead>
                  <TableHead>Tên dịch vụ &amp; Nội dung công việc</TableHead>
                  <TableHead>Nhóm</TableHead>
                  <TableHead className="text-right">Đơn giá chuẩn</TableHead>
                  <TableHead className="text-center">Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow
                    key={item.id}
                    className={cn(!item.is_active && "bg-slate-50/50 opacity-75")}
                  >
                    <TableCell className="whitespace-nowrap font-mono text-xs font-bold text-slate-700">
                      {item.service_code}
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant="secondary" className="rounded-md">
                        {item.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold text-slate-900">
                      {formatCurrency(item.standard_price)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-center">
                      {item.is_active ? (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Đang áp dụng
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <Ban className="h-3 w-3" />
                          Ngừng dùng
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {canManage ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(item)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Sửa
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleToggleActive(item)}
                            className={cn(
                              item.is_active
                                ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            )}
                          >
                            {item.is_active ? "Ngừng dùng" : "Kích hoạt"}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Chỉ xem
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Chỉnh sửa dịch vụ (${editing.service_code})`
                : "Thêm dịch vụ mới"}
            </DialogTitle>
            <DialogDescription>
              Đơn giá này được dùng làm giá gợi ý khi lập báo giá (không ảnh hưởng báo giá đã lập trước đó).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {serverError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="service_code">
                  Mã dịch vụ <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="service_code"
                  placeholder="VD: DV-009"
                  className="font-mono uppercase"
                  {...form.register("service_code")}
                />
                {form.formState.errors.service_code ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.service_code.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>
                  Nhóm dịch vụ <span className="text-red-500">*</span>
                </Label>
                <Controller
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn nhóm dịch vụ" />
                      </SelectTrigger>
                      <SelectContent>
                        {SERVICE_CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="service_name">
                Tên dịch vụ <span className="text-red-500">*</span>
              </Label>
              <Input
                id="service_name"
                placeholder="VD: Bảo dưỡng định kỳ cấp 10.000 km"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="service_description">
                Nội dung công việc <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="service_description"
                rows={3}
                placeholder="Mô tả chi tiết các bước thực hiện của dịch vụ..."
                {...form.register("description")}
              />
              {form.formState.errors.description ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="standard_price">
                  Đơn giá chuẩn (VNĐ) <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="standard_price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  {...form.register("standard_price")}
                />
                {form.formState.errors.standard_price ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.standard_price.message}
                  </p>
                ) : null}
              </div>

              <div className="flex items-end pb-1 sm:pb-2">
                <Controller
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <div className="flex items-center gap-2.5">
                      <Switch
                        id="service_is_active"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                      <Label
                        htmlFor="service_is_active"
                        className="cursor-pointer font-medium"
                      >
                        Đang áp dụng trong báo giá
                      </Label>
                    </div>
                  )}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isPending}>
                <Plus className="h-4 w-4" />
                {isPending
                  ? "Đang lưu..."
                  : editing
                  ? "Lưu thay đổi"
                  : "Thêm dịch vụ"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
