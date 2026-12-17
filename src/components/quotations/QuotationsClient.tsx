"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  FileSpreadsheet,
  Phone,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { createQuotationAction } from "@/app/actions/quotations";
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
import {
  formatCurrency,
  formatDateTime,
  normalizeLicensePlate,
} from "@/lib/utils/format";
import {
  createQuotationFormSchema,
  type CreateQuotationFormValues,
} from "@/lib/validations/workshop";
import {
  QUOTATION_STATUS_META,
  type QuotationListItem,
  type QuotationStatus,
  type RepairOrderWithRelations,
} from "@/types/domain";

interface QuotationsClientProps {
  initialQuotations: QuotationListItem[];
  repairOrders: RepairOrderWithRelations[];
  canManage?: boolean;
}

export function QuotationsClient({
  initialQuotations,
  repairOrders,
  canManage = true,
}: QuotationsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<QuotationStatus | "ALL">(
    "ALL"
  );
  const [kindFilter, setKindFilter] = useState<"ALL" | "MAIN" | "SUPPLEMENTARY">(
    "ALL"
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const openOrders = repairOrders.filter(
    (ro) => ro.status !== "delivered" && ro.status !== "cancelled"
  );

  const form = useForm<CreateQuotationFormValues>({
    resolver: zodResolver(createQuotationFormSchema),
    mode: "onBlur",
    defaultValues: {
      repair_order_id: openOrders[0]?.id ?? "",
      title: "",
      notes: "",
      import_from_inspection: true,
    },
  });

  const selectedRoId = form.watch("repair_order_id");
  const existingForSelectedRo = initialQuotations.filter(
    (q) => q.repair_order_id === selectedRoId
  ).length;
  const selectedRo = openOrders.find((r) => r.id === selectedRoId);

  const qSearch = search.trim().toLowerCase();
  const qPlate = normalizeLicensePlate(search);

  const filtered = initialQuotations.filter((q) => {
    if (statusFilter !== "ALL" && q.status !== statusFilter) return false;
    if (kindFilter === "MAIN" && q.is_supplementary) return false;
    if (kindFilter === "SUPPLEMENTARY" && !q.is_supplementary) return false;
    if (!qSearch) return true;

    return (
      q.code.toLowerCase().includes(qSearch) ||
      q.title.toLowerCase().includes(qSearch) ||
      q.repair_order.code.toLowerCase().includes(qSearch) ||
      q.customer.full_name.toLowerCase().includes(qSearch) ||
      q.customer.phone.includes(qSearch) ||
      q.vehicle.license_plate.toLowerCase().includes(qSearch) ||
      (qPlate.length >= 2 &&
        normalizeLicensePlate(q.vehicle.license_plate).includes(qPlate))
    );
  });

  const openCreateModal = () => {
    setServerError(null);
    const firstRo = openOrders[0];
    const existingCount = firstRo
      ? initialQuotations.filter((q) => q.repair_order_id === firstRo.id).length
      : 0;
    form.reset({
      repair_order_id: firstRo?.id ?? "",
      title: firstRo
        ? existingCount > 0
          ? `Báo giá bổ sung lần ${existingCount + 1} (${firstRo.code})`
          : `Báo giá sửa chữa & bảo dưỡng (${firstRo.code})`
        : "",
      notes: "",
      import_from_inspection:
        Boolean(firstRo) && existingCount === 0 && (firstRo?.inspection_count ?? 0) > 0,
    });
    setCreateOpen(true);
  };

  const handleOrderChange = (roId: string) => {
    form.setValue("repair_order_id", roId, { shouldValidate: true });
    const ro = openOrders.find((r) => r.id === roId);
    const existingCount = initialQuotations.filter(
      (q) => q.repair_order_id === roId
    ).length;
    if (ro) {
      form.setValue(
        "title",
        existingCount > 0
          ? `Báo giá bổ sung lần ${existingCount + 1} (${ro.code})`
          : `Báo giá sửa chữa & bảo dưỡng (${ro.code})`
      );
      form.setValue(
        "import_from_inspection",
        existingCount === 0 && ro.inspection_count > 0
      );
    }
  };

  const onSubmit = (values: CreateQuotationFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = await createQuotationAction(values);
      if (!res.ok) {
        setServerError(res.error);
        toast.error(res.error);
        return;
      }

      setCreateOpen(false);
      toast.success(res.message ?? "Đã lập báo giá mới.");
      router.push(`/receptions/${res.data.repair_order_id}#quotations`);
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Quản lý Báo giá &amp; Duyệt hạng mục
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Theo dõi báo giá chính, báo giá bổ sung phát sinh, trạng thái khách duyệt và xuất phiếu Excel (.xlsx) ({initialQuotations.length} phiếu).
          </p>
        </div>

        {canManage ? (
          <Button
            type="button"
            onClick={openCreateModal}
            disabled={openOrders.length === 0}
            className="h-10 w-full sm:h-9 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Lập báo giá mới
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
              placeholder="Tìm mã báo giá, mã hồ sơ, biển số hoặc khách hàng..."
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
            <Select
              value={kindFilter}
              onValueChange={(v) =>
                setKindFilter(v as "ALL" | "MAIN" | "SUPPLEMENTARY")
              }
            >
              <SelectTrigger className="sm:w-44">
                <SelectValue placeholder="Loại báo giá" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả loại</SelectItem>
                <SelectItem value="MAIN">Báo giá chính</SelectItem>
                <SelectItem value="SUPPLEMENTARY">Bổ sung phát sinh</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) =>
                setStatusFilter(v as QuotationStatus | "ALL")
              }
            >
              <SelectTrigger className="sm:w-44">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                <SelectItem value="draft">Nháp</SelectItem>
                <SelectItem value="sent">Đã gửi khách</SelectItem>
                <SelectItem value="finalized">Đã chốt duyệt</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <FileSpreadsheet className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Không có phiếu báo giá nào khớp bộ lọc
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((q) => {
              const sMeta = QUOTATION_STATUS_META[q.status];
              return (
                <Card key={q.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {q.code}
                        </span>
                        <Badge
                          variant={q.is_supplementary ? "warning" : "default"}
                        >
                          {q.is_supplementary
                            ? `Bổ sung #${q.version_number}`
                            : "Chính"}
                        </Badge>
                        <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {q.repair_order.code}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900">{q.title}</p>

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                      <div>
                        <span className="inline-block rounded border border-slate-300 bg-white px-2 py-0.5 font-mono font-bold text-slate-900">
                          {q.vehicle.license_plate}
                        </span>
                        <span className="ml-2 text-slate-700">
                          {q.vehicle.brand} {q.vehicle.model}
                        </span>
                      </div>
                      <a
                        href={`tel:${q.customer.phone}`}
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary"
                      >
                        <Phone className="h-3 w-3" />
                        {q.customer.full_name}
                      </a>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-lg border p-2.5 text-xs">
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          Tổng báo giá ({q.item_count} mục)
                        </p>
                        <p className="font-bold text-slate-900">
                          {formatCurrency(q.total_quoted)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          Khách đồng ý ({q.approved_count}/{q.item_count})
                        </p>
                        <p className="font-bold text-emerald-700">
                          {formatCurrency(q.total_approved)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t pt-3">
                      <Button asChild className="h-9">
                        <Link href={`/receptions/${q.repair_order_id}#quotations`}>
                          Mở &amp; Duyệt
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <Button variant="outline" asChild className="h-9">
                        <a href={`/api/export/quotation/${q.id}`}>
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                          Xuất Excel
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Desktop Table */}
          <Card className="hidden overflow-hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã báo giá &amp; Loại</TableHead>
                  <TableHead>Hồ sơ / Xe / Khách hàng</TableHead>
                  <TableHead className="text-center">Duyệt hạng mục</TableHead>
                  <TableHead className="text-right">Tổng báo giá</TableHead>
                  <TableHead className="text-right">Khách đồng ý</TableHead>
                  <TableHead className="text-center">Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((q) => {
                  const sMeta = QUOTATION_STATUS_META[q.status];
                  return (
                    <TableRow key={q.id}>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/receptions/${q.repair_order_id}#quotations`}
                            className="font-mono text-xs font-bold text-primary hover:underline"
                          >
                            {q.code}
                          </Link>
                          <Badge
                            variant={q.is_supplementary ? "warning" : "default"}
                          >
                            {q.is_supplementary
                              ? `Bổ sung #${q.version_number}`
                              : "Chính"}
                          </Badge>
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-800">
                          {q.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatDateTime(q.created_at)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/receptions/${q.repair_order_id}`}
                            className="font-mono text-xs font-semibold text-slate-700 hover:underline"
                          >
                            {q.repair_order.code}
                          </Link>
                          <span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                            {q.vehicle.license_plate}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {q.customer.full_name} • {q.customer.phone}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center text-xs">
                        <span className="font-semibold text-emerald-700">
                          {q.approved_count} đồng ý
                        </span>
                        {q.rejected_count > 0 ? (
                          <span className="text-red-600">
                            {" "}
                            • {q.rejected_count} từ chối
                          </span>
                        ) : null}
                        {q.pending_count > 0 ? (
                          <span className="text-amber-700">
                            {" "}
                            • {q.pending_count} chờ
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right text-xs font-semibold text-slate-700">
                        {formatCurrency(q.total_quoted)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right text-sm font-bold text-emerald-700">
                        {formatCurrency(q.total_approved)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center">
                        <Badge variant={sMeta.variant}>{sMeta.label}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button variant="outline" size="sm" asChild>
                            <a href={`/api/export/quotation/${q.id}`}>
                              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                              Excel
                            </a>
                          </Button>
                          <Button variant="outline" size="sm" asChild>
                            <Link
                              href={`/receptions/${q.repair_order_id}#quotations`}
                            >
                              Chi tiết
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      {/* Dialog Lập báo giá từ trang danh sách */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Lập phiếu Báo giá mới</DialogTitle>
            <DialogDescription>
              Chọn hồ sơ lượt xe đang xử lý; hệ thống tự xác định là Báo giá chính hay Báo giá bổ sung phát sinh.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {serverError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label>
                Hồ sơ lượt xe <span className="text-red-500">*</span>
              </Label>
              <Controller
                control={form.control}
                name="repair_order_id"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={handleOrderChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="-- Chọn hồ sơ lượt xe --" />
                    </SelectTrigger>
                    <SelectContent>
                      {openOrders.map((ro) => (
                        <SelectItem key={ro.id} value={ro.id}>
                          {ro.code} — {ro.vehicle.license_plate} ({ro.customer.full_name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {selectedRo ? (
                <p className="text-xs text-muted-foreground">
                  {existingForSelectedRo > 0
                    ? `Hồ sơ này đã có ${existingForSelectedRo} báo giá — sẽ tạo Báo giá bổ sung lần ${existingForSelectedRo + 1}.`
                    : "Hồ sơ chưa có báo giá — sẽ tạo Báo giá chính."}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="list_quote_title">
                Tiêu đề báo giá <span className="text-red-500">*</span>
              </Label>
              <Input id="list_quote_title" {...form.register("title")} />
              {form.formState.errors.title ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            {existingForSelectedRo === 0 &&
            (selectedRo?.inspection_count ?? 0) > 0 ? (
              <Controller
                control={form.control}
                name="import_from_inspection"
                render={({ field }) => (
                  <div className="flex items-center justify-between gap-3 rounded-lg border bg-blue-50/60 p-3">
                    <div>
                      <Label
                        htmlFor="list_import_insp"
                        className="cursor-pointer font-semibold text-blue-900"
                      >
                        Lấy gợi ý từ kết quả kiểm tra ({selectedRo?.inspection_count} mục)
                      </Label>
                    </div>
                    <Switch
                      id="list_import_insp"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </div>
                )}
              />
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="list_quote_notes">Ghi chú</Label>
              <Textarea
                id="list_quote_notes"
                rows={2}
                {...form.register("notes")}
              />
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
                {isPending ? "Đang tạo..." : "Tạo & Mở chi tiết"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
