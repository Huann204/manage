"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  Cog,
  FileSpreadsheet,
  Pencil,
  Plus,
  Send,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  addQuotationItemAction,
  createQuotationAction,
  deleteQuotationItemAction,
  updateQuotationItemAction,
  updateQuotationItemApprovalAction,
  updateQuotationStatusAction,
} from "@/app/actions/quotations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import {
  createQuotationFormSchema,
  quotationItemFormSchema,
  type CreateQuotationFormValues,
  type QuotationItemFormValues,
} from "@/lib/validations/workshop";
import {
  APPROVAL_STATUS_META,
  QUOTATION_STATUS_META,
  type ApprovalStatus,
  type PartCatalogItem,
  type QuotationItem,
  type QuotationWithItems,
  type ServiceCatalogItem,
} from "@/types/domain";

interface QuotationWorkspaceProps {
  repairOrderId: string;
  repairOrderCode: string;
  inspectionCount: number;
  quotations: QuotationWithItems[];
  services: ServiceCatalogItem[];
  parts: PartCatalogItem[];
  readOnly?: boolean;
}

export function QuotationWorkspace({
  repairOrderId,
  repairOrderCode,
  inspectionCount,
  quotations,
  services,
  parts,
  readOnly = false,
}: QuotationWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [createQuoteOpen, setCreateQuoteOpen] = useState(false);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [targetQuotationId, setTargetQuotationId] = useState<string>("");
  const [editingItem, setEditingItem] = useState<QuotationItem | null>(null);
  const [approvalDialogItem, setApprovalDialogItem] = useState<{
    quotationId: string;
    item: QuotationItem;
    nextStatus: ApprovalStatus;
  } | null>(null);
  const [approvalNote, setApprovalNote] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);

  const activeServices = services.filter((s) => s.is_active);
  const activeParts = parts.filter((p) => p.is_active);
  const hasMainQuotation = quotations.length > 0;

  const createQuoteForm = useForm<CreateQuotationFormValues>({
    resolver: zodResolver(createQuotationFormSchema),
    mode: "onBlur",
    defaultValues: {
      repair_order_id: repairOrderId,
      title: "",
      notes: "",
      import_from_inspection: true,
    },
  });

  const itemForm = useForm<QuotationItemFormValues>({
    resolver: zodResolver(quotationItemFormSchema),
    mode: "onBlur",
    defaultValues: {
      item_type: "service",
      service_id: "CUSTOM",
      part_id: "CUSTOM",
      item_code: "",
      item_name: "",
      unit: "Lần",
      quantity: "1",
      unit_price: "0",
    },
  });

  const watchedType = itemForm.watch("item_type");
  const watchedQty = Number(itemForm.watch("quantity") || 0);
  const watchedPrice = Number(itemForm.watch("unit_price") || 0);
  const previewLineTotal =
    Number.isFinite(watchedQty) &&
    watchedQty > 0 &&
    Number.isFinite(watchedPrice) &&
    watchedPrice >= 0
      ? Math.round(watchedQty * watchedPrice)
      : 0;

  const openCreateQuoteModal = () => {
    setServerError(null);
    const nextRound = quotations.length + 1;
    createQuoteForm.reset({
      repair_order_id: repairOrderId,
      title: hasMainQuotation
        ? `Báo giá bổ sung lần ${nextRound} (Phát sinh ${repairOrderCode})`
        : `Báo giá sửa chữa & bảo dưỡng (${repairOrderCode})`,
      notes: "",
      import_from_inspection: !hasMainQuotation && inspectionCount > 0,
    });
    setCreateQuoteOpen(true);
  };

  const handleCreateQuotation = (values: CreateQuotationFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = await createQuotationAction(values);
      if (!res.ok) {
        setServerError(res.error);
        toast.error(res.error);
        return;
      }
      setCreateQuoteOpen(false);
      toast.success(res.message ?? "Đã lập báo giá mới.");
      router.refresh();
    });
  };

  const openAddItemModal = (quotationId: string) => {
    setTargetQuotationId(quotationId);
    setEditingItem(null);
    setServerError(null);
    const firstSvc = activeServices[0];
    itemForm.reset({
      item_type: "service",
      service_id: firstSvc?.id ?? "CUSTOM",
      part_id: "CUSTOM",
      item_code: firstSvc?.service_code ?? "DV-TC",
      item_name: firstSvc?.name ?? "",
      unit: "Lần",
      quantity: "1",
      unit_price: firstSvc ? String(firstSvc.standard_price) : "0",
    });
    setItemDialogOpen(true);
  };

  const openEditItemModal = (quotationId: string, item: QuotationItem) => {
    setTargetQuotationId(quotationId);
    setEditingItem(item);
    setServerError(null);
    itemForm.reset({
      item_type: item.item_type,
      service_id: item.service_id ?? "CUSTOM",
      part_id: item.part_id ?? "CUSTOM",
      item_code: item.item_code,
      item_name: item.item_name,
      unit: item.unit,
      quantity: String(item.quantity),
      unit_price: String(item.unit_price),
    });
    setItemDialogOpen(true);
  };

  const handleItemTypeChange = (nextType: "service" | "part") => {
    itemForm.setValue("item_type", nextType);
    if (nextType === "service") {
      const svc = activeServices[0];
      itemForm.setValue("part_id", "CUSTOM");
      itemForm.setValue("service_id", svc?.id ?? "CUSTOM");
      if (svc) {
        itemForm.setValue("item_code", svc.service_code);
        itemForm.setValue("item_name", svc.name);
        itemForm.setValue("unit", "Lần");
        itemForm.setValue("unit_price", String(svc.standard_price));
      }
    } else {
      const part = activeParts[0];
      itemForm.setValue("service_id", "CUSTOM");
      itemForm.setValue("part_id", part?.id ?? "CUSTOM");
      if (part) {
        itemForm.setValue("item_code", part.part_code);
        itemForm.setValue("item_name", part.name);
        itemForm.setValue("unit", part.unit);
        itemForm.setValue("unit_price", String(part.reference_price));
      }
    }
  };

  const handleSelectServiceCatalog = (serviceId: string) => {
    itemForm.setValue("service_id", serviceId);
    if (serviceId === "CUSTOM") return;
    const svc = activeServices.find((s) => s.id === serviceId);
    if (svc) {
      itemForm.setValue("item_code", svc.service_code, { shouldValidate: true });
      itemForm.setValue("item_name", svc.name, { shouldValidate: true });
      itemForm.setValue("unit", "Lần", { shouldValidate: true });
      itemForm.setValue("unit_price", String(svc.standard_price), {
        shouldValidate: true,
      });
    }
  };

  const handleSelectPartCatalog = (partId: string) => {
    itemForm.setValue("part_id", partId);
    if (partId === "CUSTOM") return;
    const part = activeParts.find((p) => p.id === partId);
    if (part) {
      itemForm.setValue("item_code", part.part_code, { shouldValidate: true });
      itemForm.setValue("item_name", part.name, { shouldValidate: true });
      itemForm.setValue("unit", part.unit, { shouldValidate: true });
      itemForm.setValue("unit_price", String(part.reference_price), {
        shouldValidate: true,
      });
    }
  };

  const handleSaveItem = (values: QuotationItemFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = editingItem
        ? await updateQuotationItemAction(
            targetQuotationId,
            editingItem.id,
            repairOrderId,
            values
          )
        : await addQuotationItemAction(targetQuotationId, repairOrderId, values);

      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              itemForm.setError(key as keyof QuotationItemFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        toast.error(res.error);
        return;
      }

      setItemDialogOpen(false);
      toast.success(res.message ?? "Đã lưu hạng mục báo giá.");
      router.refresh();
    });
  };

  const handleDeleteItem = (quotationId: string, itemId: string) => {
    startTransition(async () => {
      const res = await deleteQuotationItemAction(
        quotationId,
        itemId,
        repairOrderId
      );
      if (res.ok) {
        toast.success(res.message ?? "Đã xóa hạng mục.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const handleQuickApproval = (
    quotationId: string,
    item: QuotationItem,
    nextStatus: ApprovalStatus
  ) => {
    if (nextStatus === "rejected") {
      setApprovalNote(item.approval_note ?? "");
      setApprovalDialogItem({ quotationId, item, nextStatus });
      return;
    }

    startTransition(async () => {
      const res = await updateQuotationItemApprovalAction(
        quotationId,
        item.id,
        repairOrderId,
        { approval_status: nextStatus, approval_note: item.approval_note ?? "" }
      );
      if (res.ok) {
        toast.success(res.message ?? "Đã cập nhật trạng thái duyệt.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const handleConfirmApprovalWithNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvalDialogItem) return;
    startTransition(async () => {
      const res = await updateQuotationItemApprovalAction(
        approvalDialogItem.quotationId,
        approvalDialogItem.item.id,
        repairOrderId,
        {
          approval_status: approvalDialogItem.nextStatus,
          approval_note: approvalNote,
        }
      );
      if (res.ok) {
        setApprovalDialogItem(null);
        toast.success(res.message ?? "Đã ghi nhận lý do từ chối.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const handleMarkSent = (quotationId: string) => {
    startTransition(async () => {
      const res = await updateQuotationStatusAction(
        quotationId,
        repairOrderId,
        "sent"
      );
      if (res.ok) {
        toast.success("Đã chuyển báo giá sang trạng thái Đã gửi khách.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <section id="quotations" className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Báo giá &amp; Khách duyệt hạng mục ({quotations.length} đợt)
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Lập báo giá chính và báo giá bổ sung phát sinh; chọn từ danh mục, điều chỉnh đơn giá và ghi nhận khách đồng ý / từ chối từng hạng mục.
          </p>
        </div>

        {!readOnly ? (
          <Button
            type="button"
            onClick={openCreateQuoteModal}
            className="h-10 w-full shrink-0 sm:h-9 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            {hasMainQuotation
              ? "Tạo báo giá bổ sung"
              : "Lập báo giá chính"}
          </Button>
        ) : null}
      </div>

      {quotations.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <FileSpreadsheet className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">
              Hồ sơ chưa có phiếu báo giá nào
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Bấm &ldquo;Lập báo giá chính&rdquo; để khởi tạo báo giá và tự động lấy gợi ý từ kết quả kiểm tra xe.
            </p>
          </CardContent>
        </Card>
      ) : (
        quotations.map((q) => {
          const qMeta = QUOTATION_STATUS_META[q.status];
          const nonApproved = Math.max(0, q.total_quoted - q.total_approved);

          return (
            <Card key={q.id} className="overflow-hidden">
              <CardHeader className="border-b bg-slate-50/70 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {q.code}
                      </span>
                      <Badge variant={q.is_supplementary ? "warning" : "default"}>
                        {q.is_supplementary
                          ? `Bổ sung #${q.version_number}`
                          : "Báo giá chính"}
                      </Badge>
                      <Badge variant={qMeta.variant}>{qMeta.label}</Badge>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 sm:text-base">
                      {q.title}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Lập lúc {formatDateTime(q.created_at)}
                      {q.notes ? ` • ${q.notes}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!readOnly ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => openAddItemModal(q.id)}
                        className="h-9 flex-1 sm:flex-none"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm hạng mục
                      </Button>
                    ) : null}
                    {!readOnly && q.status === "draft" && q.items.length > 0 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleMarkSent(q.id)}
                        className="h-9"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Gửi khách
                      </Button>
                    ) : null}
                    <Button variant="outline" size="sm" asChild className="h-9">
                      <a href={`/api/export/quotation/${q.id}`}>
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                        Xuất Excel
                      </a>
                    </Button>
                  </div>
                </div>

                {/* Thanh tổng hợp tiền */}
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs sm:gap-3">
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Tổng đề xuất
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-slate-900 sm:text-sm">
                      {formatCurrency(q.total_quoted)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2">
                    <p className="text-[11px] font-medium text-emerald-700">
                      Khách đồng ý
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-emerald-700 sm:text-sm">
                      {formatCurrency(q.total_approved)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Từ chối / Chờ
                    </p>
                    <p className="mt-0.5 font-bold tabular-nums text-slate-700 sm:text-sm">
                      {formatCurrency(nonApproved)}
                    </p>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-3 sm:p-5">
                {q.items.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-muted-foreground">
                    Đợt báo giá này chưa có hạng mục nào. Bấm &ldquo;Thêm hạng mục&rdquo; để chọn dịch vụ hoặc phụ tùng.
                  </div>
                ) : (
                  <>
                    {/* Mobile Cards cho hạng mục báo giá */}
                    <div className="space-y-3 md:hidden">
                      {q.items.map((item) => {
                        const aMeta =
                          APPROVAL_STATUS_META[item.approval_status];
                        return (
                          <div
                            key={item.id}
                            className={cn(
                              "rounded-xl border p-3.5",
                              item.approval_status === "rejected"
                                ? "border-slate-200 bg-slate-50/70 opacity-75"
                                : "border-slate-200 bg-white"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="outline" className="text-[10px]">
                                  {item.item_type === "service" ? (
                                    <Wrench className="h-3 w-3 text-emerald-600" />
                                  ) : (
                                    <Cog className="h-3 w-3 text-amber-600" />
                                  )}
                                  {item.item_code}
                                </Badge>
                                <Badge variant={aMeta.variant}>
                                  {aMeta.label}
                                </Badge>
                              </div>
                              <span
                                className={cn(
                                  "text-sm font-bold",
                                  item.approval_status === "rejected"
                                    ? "text-slate-400 line-through"
                                    : "text-primary"
                                )}
                              >
                                {formatCurrency(item.line_total)}
                              </span>
                            </div>

                            <p className="mt-2 text-sm font-semibold text-slate-900">
                              {item.item_name}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              SL: <strong>{item.quantity}</strong> {item.unit} ×{" "}
                              {formatCurrency(item.unit_price)}
                            </p>
                            {item.approval_note ? (
                              <p className="mt-1 text-xs italic text-slate-600">
                                Ghi chú: {item.approval_note}
                              </p>
                            ) : null}

                            {!readOnly ? (
                              <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-2.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={
                                    item.approval_status === "approved"
                                      ? "default"
                                      : "outline"
                                  }
                                  disabled={isPending}
                                  onClick={() =>
                                    handleQuickApproval(q.id, item, "approved")
                                  }
                                  className="h-8 flex-1 text-xs"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Đồng ý
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={
                                    item.approval_status === "rejected"
                                      ? "destructive"
                                      : "outline"
                                  }
                                  disabled={isPending}
                                  onClick={() =>
                                    handleQuickApproval(q.id, item, "rejected")
                                  }
                                  className="h-8 flex-1 text-xs"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Từ chối
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  onClick={() => openEditItemModal(q.id, item)}
                                  className="h-8 w-8"
                                  title="Sửa hạng mục"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  disabled={isPending}
                                  onClick={() => handleDeleteItem(q.id, item.id)}
                                  className="h-8 w-8 text-red-600 hover:bg-red-50"
                                  title="Xóa hạng mục"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Table cho hạng mục báo giá */}
                    <div className="hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Loại &amp; Mã</TableHead>
                            <TableHead>Tên dịch vụ / Phụ tùng</TableHead>
                            <TableHead className="text-center">SL / ĐVT</TableHead>
                            <TableHead className="text-right">Đơn giá</TableHead>
                            <TableHead className="text-right">Thành tiền</TableHead>
                            <TableHead className="text-center">
                              Khách duyệt
                            </TableHead>
                            <TableHead className="text-right">Thao tác</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {q.items.map((item) => (
                            <TableRow
                              key={item.id}
                              className={cn(
                                item.approval_status === "rejected" &&
                                  "bg-slate-50/50 opacity-75"
                              )}
                            >
                              <TableCell className="whitespace-nowrap">
                                <Badge variant="outline" className="font-mono text-xs">
                                  {item.item_type === "service" ? (
                                    <Wrench className="h-3 w-3 text-emerald-600" />
                                  ) : (
                                    <Cog className="h-3 w-3 text-amber-600" />
                                  )}
                                  {item.item_code}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <p className="font-semibold text-slate-900">
                                  {item.item_name}
                                </p>
                                {item.approval_note ? (
                                  <p className="mt-0.5 text-xs italic text-muted-foreground">
                                    {item.approval_note}
                                  </p>
                                ) : null}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-center text-xs tabular-nums">
                                <strong>{item.quantity}</strong> {item.unit}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right text-xs tabular-nums">
                                {formatCurrency(item.unit_price)}
                              </TableCell>
                              <TableCell
                                className={cn(
                                  "whitespace-nowrap text-right font-semibold tabular-nums",
                                  item.approval_status === "rejected"
                                    ? "text-slate-400 line-through"
                                    : "text-slate-900"
                                )}
                              >
                                {formatCurrency(item.line_total)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-center">
                                {readOnly ? (
                                  <Badge
                                    variant={
                                      APPROVAL_STATUS_META[item.approval_status]
                                        .variant
                                    }
                                  >
                                    {
                                      APPROVAL_STATUS_META[item.approval_status]
                                        .label
                                    }
                                  </Badge>
                                ) : (
                                  <div
                                    className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
                                    role="group"
                                    aria-label="Trạng thái khách duyệt"
                                  >
                                    <button
                                      type="button"
                                      disabled={isPending}
                                      onClick={() =>
                                        handleQuickApproval(
                                          q.id,
                                          item,
                                          "approved"
                                        )
                                      }
                                      className={cn(
                                        "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                        item.approval_status === "approved"
                                          ? "bg-emerald-600 text-white shadow-sm"
                                          : "text-slate-600 hover:text-emerald-700"
                                      )}
                                      title="Khách đồng ý"
                                    >
                                      Đồng ý
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isPending}
                                      onClick={() =>
                                        handleQuickApproval(
                                          q.id,
                                          item,
                                          "rejected"
                                        )
                                      }
                                      className={cn(
                                        "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                        item.approval_status === "rejected"
                                          ? "bg-red-600 text-white shadow-sm"
                                          : "text-slate-600 hover:text-red-700"
                                      )}
                                      title="Khách từ chối"
                                    >
                                      Từ chối
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isPending}
                                      onClick={() =>
                                        handleQuickApproval(
                                          q.id,
                                          item,
                                          "pending"
                                        )
                                      }
                                      className={cn(
                                        "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                        item.approval_status === "pending"
                                          ? "bg-amber-500 text-white shadow-sm"
                                          : "text-slate-600 hover:text-amber-700"
                                      )}
                                      title="Chờ khách duyệt"
                                    >
                                      Chờ
                                    </button>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right">
                                {readOnly ? (
                                  <span className="text-[11px] text-muted-foreground">
                                    Chỉ xem
                                  </span>
                                ) : (
                                  <div className="inline-flex items-center gap-1">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      onClick={() =>
                                        openEditItemModal(q.id, item)
                                      }
                                      className="h-8 w-8"
                                      title="Sửa số lượng / đơn giá"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      disabled={isPending}
                                      onClick={() =>
                                        handleDeleteItem(q.id, item.id)
                                      }
                                      className="h-8 w-8 text-red-600 hover:bg-red-50"
                                      title="Xóa dòng"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })
      )}

      {/* Dialog Tạo đợt Báo giá (Chính / Bổ sung) */}
      <Dialog open={createQuoteOpen} onOpenChange={setCreateQuoteOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {hasMainQuotation
                ? "Tạo Báo giá bổ sung (Phát sinh)"
                : "Lập Báo giá chính"}
            </DialogTitle>
            <DialogDescription>
              Báo giá gắn với hồ sơ {repairOrderCode}. Bạn có thể thêm, chỉnh giá và duyệt từng hạng mục ngay sau khi tạo.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={createQuoteForm.handleSubmit(handleCreateQuotation)}
            className="space-y-4"
          >
            {serverError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="quote_title">
                Tiêu đề đợt báo giá <span className="text-red-500">*</span>
              </Label>
              <Input
                id="quote_title"
                {...createQuoteForm.register("title")}
              />
              {createQuoteForm.formState.errors.title ? (
                <p className="text-xs text-red-600">
                  {createQuoteForm.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            {!hasMainQuotation && inspectionCount > 0 ? (
              <Controller
                control={createQuoteForm.control}
                name="import_from_inspection"
                render={({ field }) => (
                  <div className="flex items-center justify-between gap-3 rounded-lg border bg-blue-50/60 p-3">
                    <div>
                      <Label
                        htmlFor="import_insp"
                        className="cursor-pointer font-semibold text-blue-900"
                      >
                        Tự động lấy gợi ý từ Kiểm tra xe ({inspectionCount} mục)
                      </Label>
                      <p className="mt-0.5 text-[11px] text-blue-800/80">
                        Chuyển các dịch vụ &amp; phụ tùng đã đề xuất khi kiểm tra sang báo giá này.
                      </p>
                    </div>
                    <Switch
                      id="import_insp"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </div>
                )}
              />
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="quote_notes">Ghi chú báo giá</Label>
              <Textarea
                id="quote_notes"
                rows={2}
                placeholder="VD: Phát sinh thêm khi tháo kiểm tra chi tiết..."
                {...createQuoteForm.register("notes")}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateQuoteOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isPending}>
                <Plus className="h-4 w-4" />
                {isPending ? "Đang tạo..." : "Tạo phiếu báo giá"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Thêm / Sửa Hạng mục Báo giá */}
      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingItem
                ? `Sửa hạng mục (${editingItem.item_code})`
                : "Thêm hạng mục vào Báo giá"}
            </DialogTitle>
            <DialogDescription>
              Chọn từ danh mục để điền nhanh đơn giá chuẩn (có thể chỉnh sửa đơn giá riêng cho lượt xe này).
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={itemForm.handleSubmit(handleSaveItem)}
            className="space-y-4"
          >
            {serverError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Loại hạng mục</Label>
                <Select
                  value={watchedType}
                  onValueChange={(v) =>
                    handleItemTypeChange(v as "service" | "part")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="service">Dịch vụ / Tiền công</SelectItem>
                    <SelectItem value="part">Phụ tùng thay thế</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>
                  {watchedType === "service"
                    ? "Chọn từ Danh mục Dịch vụ"
                    : "Chọn từ Danh mục Phụ tùng"}
                </Label>
                {watchedType === "service" ? (
                  <Controller
                    control={itemForm.control}
                    name="service_id"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={handleSelectServiceCatalog}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn dịch vụ" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CUSTOM">
                            -- Nhập tự do / Ngoài danh mục --
                          </SelectItem>
                          {activeServices.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.service_code} - {s.name} (
                              {formatCurrency(s.standard_price)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                ) : (
                  <Controller
                    control={itemForm.control}
                    name="part_id"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={handleSelectPartCatalog}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Chọn phụ tùng" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CUSTOM">
                            -- Nhập tự do / Ngoài danh mục --
                          </SelectItem>
                          {activeParts.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.part_code} - {p.name} (
                              {formatCurrency(p.reference_price)}/{p.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="q_item_code">
                  Mã hạng mục <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="q_item_code"
                  className="font-mono uppercase"
                  {...itemForm.register("item_code")}
                />
                {itemForm.formState.errors.item_code ? (
                  <p className="text-xs text-red-600">
                    {itemForm.formState.errors.item_code.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="q_item_name">
                  Tên hạng mục <span className="text-red-500">*</span>
                </Label>
                <Input id="q_item_name" {...itemForm.register("item_name")} />
                {itemForm.formState.errors.item_name ? (
                  <p className="text-xs text-red-600">
                    {itemForm.formState.errors.item_name.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="q_unit">
                  ĐVT <span className="text-red-500">*</span>
                </Label>
                <Input id="q_unit" {...itemForm.register("unit")} />
                {itemForm.formState.errors.unit ? (
                  <p className="text-xs text-red-600">
                    {itemForm.formState.errors.unit.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="q_qty">
                  Số lượng <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="q_qty"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  {...itemForm.register("quantity")}
                />
                {itemForm.formState.errors.quantity ? (
                  <p className="text-xs text-red-600">
                    {itemForm.formState.errors.quantity.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="q_price">
                  Đơn giá (VNĐ) <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="q_price"
                  type="number"
                  inputMode="numeric"
                  step={1000}
                  {...itemForm.register("unit_price")}
                />
                {itemForm.formState.errors.unit_price ? (
                  <p className="text-xs text-red-600">
                    {itemForm.formState.errors.unit_price.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-slate-50 px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-600">
                Thành tiền tạm tính:
              </span>
              <span className="text-base font-bold text-primary">
                {formatCurrency(previewLineTotal)}
              </span>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setItemDialogOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isPending}>
                <Plus className="h-4 w-4" />
                {isPending
                  ? "Đang lưu..."
                  : editingItem
                  ? "Lưu thay đổi"
                  : "Thêm vào báo giá"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog ghi chú khi Khách từ chối hạng mục */}
      <Dialog
        open={Boolean(approvalDialogItem)}
        onOpenChange={(next) => !next && setApprovalDialogItem(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ghi nhận khách từ chối hạng mục</DialogTitle>
            <DialogDescription>
              {approvalDialogItem?.item.item_name} (
              {approvalDialogItem
                ? formatCurrency(approvalDialogItem.item.line_total)
                : ""}
              )
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmApprovalWithNote} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="approval_note">Lý do từ chối / Ghi chú</Label>
              <Textarea
                id="approval_note"
                rows={2}
                value={approvalNote}
                onChange={(e) => setApprovalNote(e.target.value)}
                placeholder="VD: Khách hẹn lần bảo dưỡng sau mới thay..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setApprovalDialogItem(null)}
              >
                Hủy
              </Button>
              <Button type="submit" variant="destructive" disabled={isPending}>
                Xác nhận khách từ chối
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
