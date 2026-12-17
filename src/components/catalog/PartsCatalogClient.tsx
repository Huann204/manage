"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Ban,
  CheckCircle2,
  Cog,
  Info,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createPartAction,
  togglePartActiveAction,
  updatePartAction,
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
  partFormSchema,
  type PartFormValues,
} from "@/lib/validations/foundation";
import {
  PART_CATEGORIES,
  PART_UNITS,
  type PartCatalogItem,
} from "@/types/domain";

interface PartsCatalogClientProps {
  initialParts: PartCatalogItem[];
}

const EMPTY_VALUES: PartFormValues = {
  part_code: "",
  name: "",
  category: PART_CATEGORIES[0],
  unit: PART_UNITS[0],
  reference_price: "0",
  is_active: true,
  notes: "",
};

export function PartsCatalogClient({ initialParts }: PartsCatalogClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">(
    "ALL"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PartCatalogItem | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<PartFormValues>({
    resolver: zodResolver(partFormSchema),
    mode: "onBlur",
    defaultValues: EMPTY_VALUES,
  });

  const q = search.trim().toLowerCase();
  const filtered = initialParts.filter((p) => {
    if (categoryFilter !== "ALL" && p.category !== categoryFilter) return false;
    if (statusFilter === "ACTIVE" && !p.is_active) return false;
    if (statusFilter === "INACTIVE" && p.is_active) return false;
    if (!q) return true;
    return (
      p.part_code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.unit.toLowerCase().includes(q) ||
      (p.notes ?? "").toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    const nextNum = initialParts.length + 1;
    setEditing(null);
    setServerError(null);
    form.reset({
      ...EMPTY_VALUES,
      part_code: `PT-${String(nextNum).padStart(3, "0")}`,
    });
    setModalOpen(true);
  };

  const openEdit = (item: PartCatalogItem) => {
    setEditing(item);
    setServerError(null);
    form.reset({
      part_code: item.part_code,
      name: item.name,
      category: item.category,
      unit: item.unit,
      reference_price: String(item.reference_price),
      is_active: item.is_active,
      notes: item.notes ?? "",
    });
    setModalOpen(true);
  };

  const onSubmit = (values: PartFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = editing
        ? await updatePartAction(editing.id, values)
        : await createPartAction(values);

      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (key in EMPTY_VALUES && messages[0]) {
              form.setError(key as keyof PartFormValues, {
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
      toast.success(res.message ?? "Đã lưu thông tin phụ tùng.");
      router.refresh();
    });
  };

  const handleToggleActive = (item: PartCatalogItem) => {
    startTransition(async () => {
      const res = await togglePartActiveAction(item.id, !item.is_active);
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
            Danh mục Phụ tùng
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Quản lý mã, nhóm, ĐVT và đơn giá tham khảo để lập báo giá ({initialParts.length} mã).
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="h-10 w-full sm:h-9 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Thêm phụ tùng
        </Button>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-blue-900 sm:px-4 sm:py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>
          <strong>Phạm vi đề tài:</strong> Danh mục phụ tùng lưu thông tin nhận
          diện, đơn vị tính và đơn giá tham khảo phục vụ lập báo giá —{" "}
          <strong>
            không quản lý số lượng tồn kho và giao dịch nhập, xuất kho
          </strong>
          .
        </span>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã phụ tùng, tên phụ tùng hoặc ghi chú..."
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
                <SelectValue placeholder="Nhóm phụ tùng" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả nhóm PT</SelectItem>
                {PART_CATEGORIES.map((cat) => (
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
                <SelectItem value="ACTIVE">Đang sử dụng</SelectItem>
                <SelectItem value="INACTIVE">Ngừng sử dụng</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <Cog className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Không có phụ tùng nào phù hợp bộ lọc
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
                        {item.part_code}
                      </span>
                      {item.is_active ? (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Đang dùng
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <Ban className="h-3 w-3" />
                          Ngừng dùng
                        </Badge>
                      )}
                    </div>
                    <span className="text-sm font-bold text-primary">
                      {formatCurrency(item.reference_price)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        / {item.unit}
                      </span>
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {item.name}
                    </p>
                    <Badge variant="secondary" className="mt-1.5 rounded-md">
                      {item.category}
                    </Badge>
                    {item.notes ? (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {item.notes}
                      </p>
                    ) : null}
                  </div>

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
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Bảng đầy đủ cho tablet / desktop */}
          <Card className="hidden overflow-hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã PT</TableHead>
                  <TableHead>Tên phụ tùng</TableHead>
                  <TableHead>Nhóm</TableHead>
                  <TableHead className="text-center">ĐVT</TableHead>
                  <TableHead className="text-right">Đơn giá tham khảo</TableHead>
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
                      {item.part_code}
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      {item.notes ? (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.notes}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant="secondary" className="rounded-md">
                        {item.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-center text-xs font-semibold text-slate-700">
                      {item.unit}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold text-slate-900">
                      {formatCurrency(item.reference_price)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-center">
                      {item.is_active ? (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Đang dùng
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <Ban className="h-3 w-3" />
                          Ngừng dùng
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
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
                ? `Cập nhật phụ tùng (${editing.part_code})`
                : "Thêm phụ tùng mới"}
            </DialogTitle>
            <DialogDescription>
              Đơn giá tham khảo hỗ trợ điền nhanh vào chi tiết báo giá và có thể điều chỉnh theo từng xe.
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
                <Label htmlFor="part_code">
                  Mã phụ tùng <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="part_code"
                  placeholder="VD: PT-013"
                  className="font-mono uppercase"
                  {...form.register("part_code")}
                />
                {form.formState.errors.part_code ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.part_code.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>
                  Nhóm phụ tùng <span className="text-red-500">*</span>
                </Label>
                <Controller
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn nhóm phụ tùng" />
                      </SelectTrigger>
                      <SelectContent>
                        {PART_CATEGORIES.map((cat) => (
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
              <Label htmlFor="part_name">
                Tên phụ tùng <span className="text-red-500">*</span>
              </Label>
              <Input
                id="part_name"
                placeholder="VD: Lọc nhớt động cơ Bosch"
                {...form.register("name")}
              />
              {form.formState.errors.name ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="part_unit">
                  Đơn vị tính <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="part_unit"
                  list="part-units-list"
                  placeholder="Cái, Bộ, Lít..."
                  {...form.register("unit")}
                />
                <datalist id="part-units-list">
                  {PART_UNITS.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
                {form.formState.errors.unit ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.unit.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reference_price">
                  Đơn giá tham khảo (VNĐ){" "}
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="reference_price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  {...form.register("reference_price")}
                />
                {form.formState.errors.reference_price ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.reference_price.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="part_notes">Ghi chú / Quy cách</Label>
              <Textarea
                id="part_notes"
                rows={2}
                placeholder="VD: Dùng cho xe Toyota Vios, Altis; quy cách hộp 4 lít..."
                {...form.register("notes")}
              />
            </div>

            <Controller
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <div className="flex items-center gap-2.5">
                  <Switch
                    id="part_is_active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                  <Label
                    htmlFor="part_is_active"
                    className="cursor-pointer font-medium"
                  >
                    Đang sử dụng để lập báo giá
                  </Label>
                </div>
              )}
            />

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
                  : "Thêm phụ tùng"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
