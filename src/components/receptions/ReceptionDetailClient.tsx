"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CalendarClock,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Cog,
  Fuel,
  Gauge,
  Phone,
  Plus,
  Trash2,
  Wrench,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  addInspectionItemAction,
  deleteInspectionItemAction,
  updateReceptionStatusAction,
} from "@/app/actions/receptions";
import { PaymentWorkspace } from "@/components/finance/PaymentWorkspace";
import { QuotationWorkspace } from "@/components/quotations/QuotationWorkspace";
import { WorkOrderWorkspace } from "@/components/work-orders/WorkOrderWorkspace";
import { hasPermission } from "@/lib/auth/permissions";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
} from "@/lib/utils/format";
import {
  inspectionItemFormSchema,
  type InspectionItemFormValues,
} from "@/lib/validations/workshop";
import {
  INSPECTION_AREAS,
  INSPECTION_SEVERITY_META,
  PAYMENT_STATUS_META,
  REPAIR_ORDER_STATUS_META,
  type PartCatalogItem,
  type RepairOrderDetail,
  type ServiceCatalogItem,
  type Technician,
  type UserRole,
} from "@/types/domain";

interface ReceptionDetailClientProps {
  detail: RepairOrderDetail;
  services: ServiceCatalogItem[];
  parts: PartCatalogItem[];
  technicians: Technician[];
  userRole: UserRole;
}

const STEPPER_ITEMS = [
  { step: 1, label: "Đặt lịch" },
  { step: 2, label: "Tiếp nhận" },
  { step: 3, label: "Kiểm tra" },
  { step: 4, label: "Báo giá" },
  { step: 5, label: "Lệnh sửa" },
  { step: 6, label: "Phân công" },
  { step: 7, label: "QC" },
  { step: 8, label: "Bàn giao" },
];

const EMPTY_INSPECTION: InspectionItemFormValues = {
  system_area: INSPECTION_AREAS[0],
  finding: "",
  severity: "medium",
  recommended_action: "",
  suggested_service_id: "NONE",
  suggested_part_id: "NONE",
};

export function ReceptionDetailClient({
  detail,
  services,
  parts,
  technicians,
  userRole,
}: ReceptionDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const canManageReceptions = hasPermission(userRole, "receptions:manage");
  const canManageInspections = hasPermission(userRole, "inspections:manage");
  const canViewQuotations = hasPermission(userRole, "quotations:view");
  const canManageQuotations = hasPermission(userRole, "quotations:manage");
  const canViewWorkOrders = hasPermission(userRole, "work_orders:view");
  const canManageWorkOrders = hasPermission(userRole, "work_orders:manage");
  const canUpdateTaskProgress = hasPermission(userRole, "tasks:update_progress");
  const canManageQc = hasPermission(userRole, "qc:manage");
  const canHandover = hasPermission(userRole, "handover:manage");
  const canViewPayments = hasPermission(userRole, "payments:view");
  const canManageFinance = hasPermission(userRole, "finance:manage");

  const form = useForm<InspectionItemFormValues>({
    resolver: zodResolver(inspectionItemFormSchema),
    mode: "onBlur",
    defaultValues: EMPTY_INSPECTION,
  });

  const statusMeta = REPAIR_ORDER_STATUS_META[detail.status];
  const currentStep = statusMeta.step;
  const activeServices = services.filter((s) => s.is_active);
  const activeParts = parts.filter((p) => p.is_active);

  const openAddModal = () => {
    setServerError(null);
    form.reset(EMPTY_INSPECTION);
    setModalOpen(true);
  };

  const handleStartInspection = () => {
    startTransition(async () => {
      const res = await updateReceptionStatusAction(detail.id, "inspecting");
      if (res.ok) {
        toast.success("Đã chuyển hồ sơ sang công đoạn Kiểm tra xe.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const onSubmitInspection = (values: InspectionItemFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = await addInspectionItemAction(detail.id, values);
      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              form.setError(key as keyof InspectionItemFormValues, {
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
      toast.success(res.message ?? "Đã thêm hạng mục kiểm tra.");
      router.refresh();
    });
  };

  const handleDeleteItem = (itemId: string) => {
    startTransition(async () => {
      const res = await deleteInspectionItemAction(detail.id, itemId);
      if (res.ok) {
        toast.success(res.message ?? "Đã xóa hạng mục.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" asChild className="shrink-0">
            <Link href="/receptions" title="Quay lại danh sách tiếp nhận">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-slate-900">
                {detail.code}
              </span>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              {detail.appointment ? (
                <Badge variant="outline" className="text-[11px]">
                  <CalendarClock className="h-3 w-3" />
                  Từ hẹn {detail.appointment.code}
                </Badge>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tiếp nhận lúc {formatDateTime(detail.received_at)} •{" "}
              <span className="font-semibold text-slate-700">
                {detail.vehicle.license_plate}
              </span>{" "}
              ({detail.vehicle.brand} {detail.vehicle.model})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {canViewWorkOrders &&
          (detail.work_order_code || detail.total_amount > 0) ? (
            <Button
              type="button"
              variant="outline"
              asChild
              className="h-10 sm:h-9"
            >
              <a href="#work-order">
                <ClipboardCheck className="h-4 w-4 text-primary" />
                {detail.work_order_code ?? "Lệnh sửa chữa"}
              </a>
            </Button>
          ) : null}
          {canManageReceptions && detail.status === "received" ? (
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={handleStartInspection}
              className="h-10 flex-1 sm:h-9 sm:flex-none"
            >
              <Wrench className="h-4 w-4" />
              Bắt đầu kiểm tra
            </Button>
          ) : null}
          {canManageInspections ? (
            <Button
              type="button"
              onClick={openAddModal}
              className="h-10 flex-1 sm:h-9 sm:flex-none"
            >
              <Plus className="h-4 w-4" />
              Ghi phát hiện kiểm tra
            </Button>
          ) : null}
        </div>
      </div>

      {/* Thanh tiến trình 8 bước của lượt xe */}
      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8 sm:gap-2">
            {STEPPER_ITEMS.map((item) => {
              const done = currentStep > item.step;
              const active = currentStep === item.step;
              return (
                <div
                  key={item.step}
                  className={cn(
                    "flex flex-col items-center rounded-lg border px-1.5 py-2 text-center text-[11px]",
                    active
                      ? "border-primary bg-blue-50 font-bold text-primary"
                      : done
                      ? "border-emerald-200 bg-emerald-50/70 font-medium text-emerald-700"
                      : "border-slate-100 bg-slate-50 text-slate-400"
                  )}
                >
                  <span
                    className={cn(
                      "mb-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
                      active
                        ? "bg-primary text-white"
                        : done
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                    )}
                  >
                    {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : item.step}
                  </span>
                  <span className="line-clamp-1">{item.label}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Cột thông tin Tiếp nhận xe */}
        <Card className="lg:col-span-4">
          <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
            <CardTitle className="flex items-center gap-2 text-sm uppercase tracking-wide text-slate-600">
              <ClipboardCheck className="h-4 w-4 text-primary" />
              Phiếu Tiếp nhận xe
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-4 pt-0 text-sm sm:p-5 sm:pt-0">
            <div className="rounded-lg border bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block rounded border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-sm font-bold text-slate-900">
                  {detail.vehicle.license_plate}
                </span>
                <span className="text-xs font-medium text-slate-600">
                  {detail.vehicle.year ? `Đời ${detail.vehicle.year}` : ""}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-1.5 font-semibold text-slate-900">
                <Car className="h-4 w-4 text-slate-400" />
                {detail.vehicle.brand} {detail.vehicle.model}
                {detail.vehicle.color ? ` (${detail.vehicle.color})` : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Gauge className="h-3.5 w-3.5 text-slate-400" />
                  ODO: <strong>{formatNumber(detail.odometer_km)} km</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Fuel className="h-3.5 w-3.5 text-slate-400" />
                  Xăng: <strong>{detail.fuel_level}</strong>
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">
                Khách hàng
              </p>
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/customers/${detail.customer.id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {detail.customer.full_name} ({detail.customer.code})
                </Link>
                <a
                  href={`tel:${detail.customer.phone}`}
                  className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Phone className="h-3 w-3 text-primary" />
                  {detail.customer.phone}
                </a>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">
                Yêu cầu của khách hàng
              </p>
              <p className="rounded-md bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-800">
                {detail.customer_request}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">
                Tình trạng xe ban đầu
              </p>
              <p className="rounded-md bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-700">
                {detail.initial_condition}
              </p>
            </div>

            {detail.notes ? (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">
                  Ghi chú tiếp nhận
                </p>
                <p className="text-xs text-slate-600">{detail.notes}</p>
              </div>
            ) : null}

            {canViewQuotations || canViewPayments ? (
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-blue-900">
                    Tổng tiền khách đã duyệt làm
                  </p>
                  <Badge
                    variant={PAYMENT_STATUS_META[detail.payment_status].variant}
                    className="text-[10px]"
                  >
                    {PAYMENT_STATUS_META[detail.payment_status].label}
                  </Badge>
                </div>
                <p className="mt-1 text-base font-bold tabular-nums text-primary">
                  {formatCurrency(detail.total_amount)}
                </p>
                <p className="mt-0.5 text-[11px] tabular-nums text-slate-600">
                  Đã thu: <strong>{formatCurrency(detail.paid_amount)}</strong> •
                  Còn nợ:{" "}
                  <strong className="text-red-700">
                    {formatCurrency(
                      Math.max(0, detail.total_amount - detail.paid_amount)
                    )}
                  </strong>
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Cột Kết quả Kiểm tra xe */}
        <div className="space-y-4 sm:space-y-6 lg:col-span-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-3 sm:p-5 sm:pb-3">
              <div>
                <CardTitle>
                  Kết quả Kiểm tra tình trạng xe ({detail.inspection_items.length})
                </CardTitle>
                <CardDescription className="mt-1">
                  Ghi nhận các vấn đề phát hiện và đề xuất dịch vụ/phụ tùng để chuyển tiếp sang bước Lập báo giá.
                </CardDescription>
              </div>
              {canManageInspections ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={openAddModal}
                  className="hidden sm:inline-flex"
                >
                  <Plus className="h-4 w-4" />
                  Thêm phát hiện
                </Button>
              ) : null}
            </CardHeader>

            <CardContent className="space-y-3 p-4 pt-0 sm:p-5 sm:pt-0">
              {detail.inspection_items.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                  <Wrench className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    Chưa có hạng mục kiểm tra nào được ghi nhận
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Kỹ thuật viên hoặc Cố vấn dịch vụ bấm &ldquo;Ghi phát hiện kiểm tra&rdquo; để nhập tình trạng thực tế.
                  </p>
                  {canManageInspections ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={openAddModal}
                      className="mt-3"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Thêm hạng mục đầu tiên
                    </Button>
                  ) : null}
                </div>
              ) : (
                detail.inspection_items.map((item, idx) => {
                  const sev = INSPECTION_SEVERITY_META[item.severity];
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-700">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {item.system_area}
                          </span>
                          <Badge variant={sev.variant}>{sev.label}</Badge>
                        </div>

                        {canManageInspections ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isPending}
                            onClick={() => handleDeleteItem(item.id)}
                            className="h-8 w-8 shrink-0 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Xóa hạng mục kiểm tra"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </div>

                      <div className="mt-2.5 space-y-1.5 text-xs sm:text-sm">
                        <p className="text-slate-900">
                          <span className="font-semibold text-slate-600">
                            Phát hiện:{" "}
                          </span>
                          {item.finding}
                        </p>
                        <p className="text-slate-800">
                          <span className="font-semibold text-slate-600">
                            Đề xuất xử lý:{" "}
                          </span>
                          {item.recommended_action}
                        </p>
                      </div>

                      {item.suggested_service || item.suggested_part ? (
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/80 pt-2.5">
                          {item.suggested_service ? (
                            <Badge
                              variant="outline"
                              className="rounded-md bg-white text-[11px] font-normal"
                            >
                              <Wrench className="h-3 w-3 text-emerald-600" />
                              <span className="font-semibold">
                                {item.suggested_service.service_code}
                              </span>
                              <span className="max-w-[200px] truncate">
                                {item.suggested_service.name}
                              </span>
                              <span className="font-semibold text-primary">
                                ({formatCurrency(item.suggested_service.standard_price)})
                              </span>
                            </Badge>
                          ) : null}

                          {item.suggested_part ? (
                            <Badge
                              variant="outline"
                              className="rounded-md bg-white text-[11px] font-normal"
                            >
                              <Cog className="h-3 w-3 text-amber-600" />
                              <span className="font-semibold">
                                {item.suggested_part.part_code}
                              </span>
                              <span className="max-w-[200px] truncate">
                                {item.suggested_part.name}
                              </span>
                              <span className="font-semibold text-primary">
                                ({formatCurrency(item.suggested_part.reference_price)}/{item.suggested_part.unit})
                              </span>
                            </Badge>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

        </div>
      </div>

      {/* Khu vực Báo giá & Khách duyệt full-width */}
      {canViewQuotations ? (
        <QuotationWorkspace
          repairOrderId={detail.id}
          repairOrderCode={detail.code}
          inspectionCount={detail.inspection_items.length}
          quotations={detail.quotations}
          services={services}
          parts={parts}
          readOnly={!canManageQuotations}
        />
      ) : null}

      {/* Khu vực Lệnh sửa chữa, Phân công KTV, QC & Bàn giao full-width */}
      {canViewWorkOrders ? (
        <WorkOrderWorkspace
          detail={detail}
          quotations={detail.quotations}
          tasks={detail.work_order_tasks}
          technicians={technicians}
          canManageWorkOrder={canManageWorkOrders}
          canUpdateProgress={canUpdateTaskProgress}
          canManageQc={canManageQc}
          canHandover={canHandover}
        />
      ) : null}

      {/* Khu vực Thanh toán, Đặt cọc & Công nợ full-width */}
      {canViewPayments ? (
        <PaymentWorkspace
          detail={detail}
          payments={detail.payments}
          canManageFinance={canManageFinance}
        />
      ) : null}

      {/* Dialog Thêm phát hiện kiểm tra xe */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Ghi nhận Kết quả Kiểm tra xe</DialogTitle>
            <DialogDescription>
              Mô tả vấn đề phát hiện và có thể gắn nhanh dịch vụ/phụ tùng đề xuất từ danh mục.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmitInspection)}
            className="space-y-4"
          >
            {serverError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>
                  Hệ thống / Khu vực kiểm tra{" "}
                  <span className="text-red-500">*</span>
                </Label>
                <Controller
                  control={form.control}
                  name="system_area"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn hệ thống" />
                      </SelectTrigger>
                      <SelectContent>
                        {INSPECTION_AREAS.map((area) => (
                          <SelectItem key={area} value={area}>
                            {area}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Mức độ ưu tiên</Label>
                <Controller
                  control={form.control}
                  name="severity"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn mức độ" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">Cần xử lý ngay</SelectItem>
                        <SelectItem value="medium">Nên làm</SelectItem>
                        <SelectItem value="low">Theo dõi thêm</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="finding">
                Vấn đề phát hiện <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="finding"
                rows={2}
                placeholder="VD: Má phanh trước mòn còn 2mm, gần chạm vạch cảnh báo..."
                {...form.register("finding")}
              />
              {form.formState.errors.finding ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.finding.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="recommended_action">
                Đề xuất sửa chữa / bảo dưỡng{" "}
                <span className="text-red-500">*</span>
              </Label>
              <Input
                id="recommended_action"
                placeholder="VD: Thay bộ má phanh trước và vệ sinh heo phanh..."
                {...form.register("recommended_action")}
              />
              {form.formState.errors.recommended_action ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.recommended_action.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Gợi ý Dịch vụ (tùy chọn)</Label>
                <Controller
                  control={form.control}
                  name="suggested_service_id"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Không chọn" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">-- Không gắn dịch vụ --</SelectItem>
                        {activeServices.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.service_code} - {s.name} ({formatCurrency(s.standard_price)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Gợi ý Phụ tùng (tùy chọn)</Label>
                <Controller
                  control={form.control}
                  name="suggested_part_id"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Không chọn" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">-- Không gắn phụ tùng --</SelectItem>
                        {activeParts.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.part_code} - {p.name} ({formatCurrency(p.reference_price)})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                {isPending ? "Đang lưu..." : "Lưu phát hiện kiểm tra"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
