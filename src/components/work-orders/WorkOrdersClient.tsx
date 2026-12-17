"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createTechnicianAction,
  syncWorkOrderAction,
  toggleTechnicianAction,
} from "@/app/actions/work-orders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { cn } from "@/lib/utils";
import {
  formatCurrency,
  formatDateTime,
  normalizeLicensePlate,
} from "@/lib/utils/format";
import {
  technicianFormSchema,
  type TechnicianFormValues,
} from "@/lib/validations/workshop";
import {
  REPAIR_ORDER_STATUS_META,
  TECHNICIAN_SPECIALTIES,
  type Technician,
  type WorkOrderSummaryItem,
} from "@/types/domain";

interface WorkOrdersClientProps {
  initialWorkOrders: WorkOrderSummaryItem[];
  technicians: Technician[];
  canManage?: boolean;
}

export function WorkOrdersClient({
  initialWorkOrders,
  technicians,
  canManage = true,
}: WorkOrdersClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [techFilter, setTechFilter] = useState("ALL");

  const [techDialogOpen, setTechDialogOpen] = useState(false);
  const [techServerError, setTechServerError] = useState<string | null>(null);

  const techForm = useForm<TechnicianFormValues>({
    resolver: zodResolver(technicianFormSchema),
    mode: "onBlur",
    defaultValues: {
      full_name: "",
      specialty: TECHNICIAN_SPECIALTIES[0],
      phone: "",
    },
  });

  const kpi = useMemo(() => {
    let repairing = 0;
    let reworkTasks = 0;
    let qcPending = 0;
    let readyOrDelivered = 0;

    for (const item of initialWorkOrders) {
      if (item.status === "repairing") repairing += 1;
      if (item.status === "qc_pending") qcPending += 1;
      if (
        item.status === "ready_for_delivery" ||
        item.status === "delivered"
      ) {
        readyOrDelivered += 1;
      }
      reworkTasks += item.rework_count;
    }

    return { repairing, reworkTasks, qcPending, readyOrDelivered };
  }, [initialWorkOrders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qPlate = q ? normalizeLicensePlate(q) : "";

    return initialWorkOrders.filter((item) => {
      if (statusFilter === "NEEDS_SYNC") {
        if (item.unsynced_approved_count === 0) return false;
      } else if (statusFilter === "REWORK") {
        if (item.rework_count === 0 && item.qc_failed_count === 0) return false;
      } else if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }

      if (
        techFilter !== "ALL" &&
        !item.technicians.some((t) => t.id === techFilter)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        (item.work_order_code?.toLowerCase().includes(q) ?? false) ||
        item.repair_order_code.toLowerCase().includes(q) ||
        item.customer.full_name.toLowerCase().includes(q) ||
        item.customer.phone.includes(q) ||
        item.vehicle.license_plate.toLowerCase().includes(q) ||
        (qPlate.length >= 2 &&
          normalizeLicensePlate(item.vehicle.license_plate).includes(qPlate)) ||
        `${item.vehicle.brand} ${item.vehicle.model}`.toLowerCase().includes(q)
      );
    });
  }, [initialWorkOrders, search, statusFilter, techFilter]);

  const handleQuickSync = (repairOrderId: string) => {
    startTransition(async () => {
      const res = await syncWorkOrderAction(repairOrderId);
      if (res.ok) {
        toast.success(res.message ?? "Đã lập lệnh sửa chữa.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const onCreateTechnician = (values: TechnicianFormValues) => {
    setTechServerError(null);
    startTransition(async () => {
      const res = await createTechnicianAction(values);
      if (!res.ok) {
        setTechServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              techForm.setError(key as keyof TechnicianFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        toast.error(res.error);
        return;
      }

      techForm.reset({
        full_name: "",
        specialty: TECHNICIAN_SPECIALTIES[0],
        phone: "",
      });
      toast.success(res.message ?? "Đã thêm kỹ thuật viên.");
      router.refresh();
    });
  };

  const handleToggleTech = (tech: Technician, nextActive: boolean) => {
    startTransition(async () => {
      const res = await toggleTechnicianAction(tech.id, nextActive);
      if (res.ok) {
        toast.success(res.message ?? "Đã cập nhật trạng thái kỹ thuật viên.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 sm:text-xl">
            <ClipboardList className="h-5 w-5 text-primary" />
            Lệnh sửa chữa, Phân công KTV &amp; Kiểm tra chất lượng (QC)
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Theo dõi tiến độ sửa chữa theo từng hạng mục đã chốt, xử lý các mục cần làm lại sau QC và bàn giao xe.
          </p>
        </div>

        {canManage ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setTechServerError(null);
              setTechDialogOpen(true);
            }}
            className="h-10 w-full shrink-0 sm:h-9 sm:w-auto"
          >
            <Users className="h-4 w-4 text-primary" />
            Quản lý Kỹ thuật viên (
            {technicians.filter((t) => t.is_active).length})
          </Button>
        ) : null}
      </div>

      {/* 4 thẻ KPI */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-3.5 sm:p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Đang sửa chữa
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
                {kpi.repairing}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Wrench className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-3.5 sm:p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Hạng mục làm lại (QC)
              </p>
              <p
                className={cn(
                  "mt-1 text-xl font-bold tabular-nums sm:text-2xl",
                  kpi.reworkTasks > 0 ? "text-red-600" : "text-slate-900"
                )}
              >
                {kpi.reworkTasks}
              </p>
            </div>
            <div
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg",
                kpi.reworkTasks > 0
                  ? "bg-red-50 text-red-600"
                  : "bg-slate-100 text-slate-500"
              )}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-3.5 sm:p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Chờ kiểm tra QC
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-amber-700 sm:text-2xl">
                {kpi.qcPending}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-3.5 sm:p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Sẵn sàng / Đã giao
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700 sm:text-2xl">
                {kpi.readyOrDelivered}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <Card>
        <CardContent className="grid gap-3 p-3.5 sm:grid-cols-12 sm:p-4">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã LSC, mã hồ sơ, biển số, tên khách hoặc SĐT..."
              className="pl-9"
            />
          </div>

          <div className="sm:col-span-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Trạng thái lệnh" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                <SelectItem value="NEEDS_SYNC">
                  Chờ lập / Đồng bộ phát sinh
                </SelectItem>
                <SelectItem value="repairing">Đang sửa chữa</SelectItem>
                <SelectItem value="REWORK">Có hạng mục làm lại</SelectItem>
                <SelectItem value="qc_pending">Chờ kiểm tra QC</SelectItem>
                <SelectItem value="ready_for_delivery">Chờ bàn giao</SelectItem>
                <SelectItem value="delivered">Đã bàn giao</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="sm:col-span-3">
            <Select value={techFilter} onValueChange={setTechFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Lọc theo KTV" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả kỹ thuật viên</SelectItem>
                {technicians.map((k) => (
                  <SelectItem key={k.id} value={k.id}>
                    {k.code} • {k.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Danh sách lệnh sửa chữa */}
      <Card>
        <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
          <CardTitle className="text-sm sm:text-base">
            Danh sách Lệnh sửa chữa &amp; Hồ sơ đã duyệt giá ({filtered.length})
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              Không có lệnh sửa chữa nào phù hợp bộ lọc hiện tại.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {filtered.map((item) => {
                  const statusMeta = REPAIR_ORDER_STATUS_META[item.status];
                  return (
                    <div
                      key={item.repair_order_id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-bold text-primary">
                              {item.work_order_code ?? "Chưa lập LSC"}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              ({item.repair_order_code})
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono font-bold text-slate-900">
                              {item.vehicle.license_plate}
                            </span>
                            <span className="font-medium text-slate-700">
                              {item.vehicle.brand} {item.vehicle.model}
                            </span>
                          </div>
                        </div>
                        <Badge variant={statusMeta.variant}>
                          {statusMeta.label}
                        </Badge>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-600">
                        <span>
                          Khách: <strong>{item.customer.full_name}</strong>
                        </span>
                        <span className="font-bold tabular-nums text-slate-900">
                          {formatCurrency(item.total_approved_amount)}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="rounded bg-white px-2 py-0.5 text-slate-700">
                          Xong:{" "}
                          <strong className="tabular-nums">
                            {item.completed_count}/{item.task_count}
                          </strong>
                        </span>
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                          Đạt QC:{" "}
                          <strong className="tabular-nums">
                            {item.qc_passed_count}/{item.task_count}
                          </strong>
                        </span>
                        {item.rework_count > 0 ? (
                          <span className="rounded bg-red-50 px-2 py-0.5 font-semibold text-red-700">
                            Làm lại: {item.rework_count}
                          </span>
                        ) : null}
                        {item.unsynced_approved_count > 0 ? (
                          <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                            +{item.unsynced_approved_count} phát sinh chưa đồng bộ
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-3 flex gap-2">
                        {canManage && item.unsynced_approved_count > 0 ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              handleQuickSync(item.repair_order_id)
                            }
                            className="h-9 flex-1 bg-amber-600 text-white hover:bg-amber-700"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {item.work_order_code
                              ? `Đồng bộ (+${item.unsynced_approved_count})`
                              : "Lập lệnh ngay"}
                          </Button>
                        ) : null}
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="h-9 flex-1 bg-white"
                        >
                          <Link
                            href={`/receptions/${item.repair_order_id}#work-order`}
                          >
                            Mở xưởng / QC
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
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
                      <TableHead>Lệnh / Hồ sơ</TableHead>
                      <TableHead>Biển số &amp; Khách</TableHead>
                      <TableHead>KTV phụ trách</TableHead>
                      <TableHead className="text-center">
                        Tiến độ &amp; QC
                      </TableHead>
                      <TableHead className="text-right">Giá trị duyệt</TableHead>
                      <TableHead className="text-center">Trạng thái</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((item) => {
                      const statusMeta = REPAIR_ORDER_STATUS_META[item.status];
                      return (
                        <TableRow key={item.repair_order_id}>
                          <TableCell className="whitespace-nowrap">
                            {item.work_order_code ? (
                              <Link
                                href={`/receptions/${item.repair_order_id}#work-order`}
                                className="font-mono text-xs font-bold text-primary hover:underline"
                              >
                                {item.work_order_code}
                              </Link>
                            ) : (
                              <Badge variant="warning" className="text-[11px]">
                                Chưa lập LSC
                              </Badge>
                            )}
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {item.repair_order_code} •{" "}
                              {formatDateTime(
                                item.work_order_created_at ?? item.received_at
                              )}
                            </p>
                          </TableCell>

                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                                {item.vehicle.license_plate}
                              </span>
                              <span className="text-xs font-medium text-slate-700">
                                {item.vehicle.brand} {item.vehicle.model}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {item.customer.full_name} • {item.customer.phone}
                            </p>
                          </TableCell>

                          <TableCell className="text-xs">
                            {item.technicians.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {item.technicians.map((k) => (
                                  <Badge
                                    key={k.id}
                                    variant="secondary"
                                    className="text-[11px]"
                                  >
                                    {k.full_name}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">
                                Chưa phân công
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="whitespace-nowrap text-center text-xs">
                            <div className="inline-flex flex-col items-center gap-1">
                              <span className="tabular-nums text-slate-700">
                                Xong{" "}
                                <strong>
                                  {item.completed_count}/{item.task_count}
                                </strong>{" "}
                                • Đạt QC{" "}
                                <strong className="text-emerald-700">
                                  {item.qc_passed_count}/{item.task_count}
                                </strong>
                              </span>
                              <div className="flex flex-wrap justify-center gap-1">
                                {item.rework_count > 0 ? (
                                  <Badge
                                    variant="destructive"
                                    className="text-[10px]"
                                  >
                                    Làm lại: {item.rework_count}
                                  </Badge>
                                ) : null}
                                {item.unsynced_approved_count > 0 ? (
                                  <Badge
                                    variant="warning"
                                    className="text-[10px]"
                                  >
                                    +{item.unsynced_approved_count} phát sinh duyệt
                                  </Badge>
                                ) : null}
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">
                            {formatCurrency(item.total_approved_amount)}
                          </TableCell>

                          <TableCell className="whitespace-nowrap text-center">
                            <Badge variant={statusMeta.variant}>
                              {statusMeta.label}
                            </Badge>
                          </TableCell>

                          <TableCell className="whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canManage && item.unsynced_approved_count > 0 ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleQuickSync(item.repair_order_id)
                                  }
                                  className="h-8 bg-amber-600 text-xs text-white hover:bg-amber-700"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  {item.work_order_code
                                    ? `Đồng bộ (+${item.unsynced_approved_count})`
                                    : "Lập lệnh"}
                                </Button>
                              ) : null}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                asChild
                                className="h-8 text-xs"
                              >
                                <Link
                                  href={`/receptions/${item.repair_order_id}#work-order`}
                                >
                                  Mở xưởng / QC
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
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialog Quản lý Kỹ thuật viên */}
      <Dialog open={techDialogOpen} onOpenChange={setTechDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Danh sách Kỹ thuật viên xưởng</DialogTitle>
            <DialogDescription>
              Thêm mới hoặc bật/tắt trạng thái sẵn sàng nhận việc của kỹ thuật viên khi phân công lệnh sửa chữa.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={techForm.handleSubmit(onCreateTechnician)}
            className="space-y-3 rounded-lg border bg-slate-50/70 p-3.5"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Thêm kỹ thuật viên mới
            </p>
            {techServerError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {techServerError}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="tech_full_name">
                  Họ tên KTV <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="tech_full_name"
                  placeholder="VD: Vũ Hoàng Nam"
                  {...techForm.register("full_name")}
                />
                {techForm.formState.errors.full_name ? (
                  <p className="text-[11px] text-red-600">
                    {techForm.formState.errors.full_name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label>
                  Chuyên môn <span className="text-red-500">*</span>
                </Label>
                <Controller
                  control={techForm.control}
                  name="specialty"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TECHNICIAN_SPECIALTIES.map((sp) => (
                          <SelectItem key={sp} value={sp}>
                            {sp}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="tech_phone">Số điện thoại</Label>
                <Input
                  id="tech_phone"
                  placeholder="090..."
                  {...techForm.register("phone")}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={isPending}>
                <Plus className="h-3.5 w-3.5" />
                {isPending ? "Đang thêm..." : "Thêm kỹ thuật viên"}
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            {technicians.map((tech) => (
              <div
                key={tech.id}
                className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {tech.code}
                    </Badge>
                    <span className="font-semibold text-slate-900">
                      {tech.full_name}
                    </span>
                    <Badge
                      variant={tech.is_active ? "success" : "secondary"}
                      className="text-[10px]"
                    >
                      {tech.is_active ? "Đang nhận việc" : "Tạm ngưng"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {tech.specialty}
                    {tech.phone ? ` • ${tech.phone}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={tech.is_active}
                    disabled={isPending}
                    onCheckedChange={(checked) =>
                      handleToggleTech(tech, checked)
                    }
                    aria-label={`Bật tắt kỹ thuật viên ${tech.full_name}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
