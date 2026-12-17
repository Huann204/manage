"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarClock,
  Check,
  ClipboardCheck,
  ExternalLink,
  Pencil,
  Phone,
  Plus,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createAppointmentAction,
  updateAppointmentAction,
  updateAppointmentStatusAction,
} from "@/app/actions/appointments";
import { ReceptionFormModal } from "@/components/receptions/ReceptionFormModal";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, normalizeLicensePlate } from "@/lib/utils/format";
import {
  appointmentFormSchema,
  type AppointmentFormValues,
} from "@/lib/validations/workshop";
import {
  APPOINTMENT_STATUS_META,
  type AppointmentStatus,
  type AppointmentWithRelations,
  type VehicleWithCustomer,
} from "@/types/domain";

interface AppointmentsClientProps {
  initialAppointments: AppointmentWithRelations[];
  vehicles: VehicleWithCustomer[];
}

function toLocalDateTimeInputValue(iso?: string): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + 2 * 60 * 60 * 1000);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AppointmentsClient({
  initialAppointments,
  vehicles,
}: AppointmentsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "ALL">(
    "ALL"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AppointmentWithRelations | null>(null);
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  const [checkingInAppt, setCheckingInAppt] =
    useState<AppointmentWithRelations | null>(null);

  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentFormSchema),
    mode: "onBlur",
    defaultValues: {
      vehicle_id: vehicles[0]?.id ?? "",
      scheduled_at: toLocalDateTimeInputValue(),
      service_request: "",
      status: "pending",
      notes: "",
    },
  });

  const q = search.trim().toLowerCase();
  const qPlate = normalizeLicensePlate(search);

  const filtered = initialAppointments.filter((a) => {
    if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
    if (!q) return true;
    return (
      a.code.toLowerCase().includes(q) ||
      a.service_request.toLowerCase().includes(q) ||
      a.customer.full_name.toLowerCase().includes(q) ||
      a.customer.phone.includes(q) ||
      a.vehicle.license_plate.toLowerCase().includes(q) ||
      (qPlate.length >= 2 &&
        normalizeLicensePlate(a.vehicle.license_plate).includes(qPlate)) ||
      `${a.vehicle.brand} ${a.vehicle.model}`.toLowerCase().includes(q)
    );
  });

  const vq = vehicleSearch.trim().toLowerCase();
  const vqNorm = normalizeLicensePlate(vehicleSearch);
  const filteredVehicles = vehicles.filter((v) => {
    if (!vq) return true;
    return (
      v.license_plate.toLowerCase().includes(vq) ||
      (vqNorm.length >= 2 && v.license_plate_norm.includes(vqNorm)) ||
      v.customer.full_name.toLowerCase().includes(vq) ||
      v.customer.phone.includes(vq)
    );
  });

  const openCreate = () => {
    setEditing(null);
    setServerError(null);
    setVehicleSearch("");
    form.reset({
      vehicle_id: vehicles[0]?.id ?? "",
      scheduled_at: toLocalDateTimeInputValue(),
      service_request: "",
      status: "pending",
      notes: "",
    });
    setModalOpen(true);
  };

  const openEdit = (appt: AppointmentWithRelations) => {
    setEditing(appt);
    setServerError(null);
    setVehicleSearch("");
    form.reset({
      vehicle_id: appt.vehicle_id,
      scheduled_at: toLocalDateTimeInputValue(appt.scheduled_at),
      service_request: appt.service_request,
      status: appt.status,
      notes: appt.notes ?? "",
    });
    setModalOpen(true);
  };

  const onSubmit = (values: AppointmentFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = editing
        ? await updateAppointmentAction(editing.id, values)
        : await createAppointmentAction(values);

      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              form.setError(key as keyof AppointmentFormValues, {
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
      toast.success(res.message ?? "Đã lưu lịch hẹn.");
      router.refresh();
    });
  };

  const handleStatusChange = (id: string, nextStatus: AppointmentStatus) => {
    startTransition(async () => {
      const res = await updateAppointmentStatusAction(id, nextStatus);
      if (res.ok) {
        toast.success(res.message ?? "Đã cập nhật trạng thái lịch hẹn.");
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
            Quản lý Lịch hẹn
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Đặt lịch trước theo xe, xác nhận khách đến và chuyển thẳng sang Tiếp nhận xe ({initialAppointments.length} lịch hẹn).
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreate}
          className="h-10 w-full sm:h-9 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Đặt lịch hẹn mới
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hẹn, biển số, tên/SĐT khách hoặc nhu cầu..."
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

          <Select
            value={statusFilter}
            onValueChange={(v) =>
              setStatusFilter(v as AppointmentStatus | "ALL")
            }
          >
            <SelectTrigger className="sm:w-48">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="pending">Chờ xác nhận</SelectItem>
              <SelectItem value="confirmed">Đã xác nhận</SelectItem>
              <SelectItem value="checked_in">Đã tiếp nhận</SelectItem>
              <SelectItem value="cancelled">Đã hủy</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <CalendarClock className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Không có lịch hẹn nào khớp bộ lọc
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((appt) => {
              const meta = APPOINTMENT_STATUS_META[appt.status];
              const canReceive =
                appt.status === "pending" || appt.status === "confirmed";

              return (
                <Card key={appt.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {appt.code}
                        </span>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <span className="text-xs font-medium text-slate-600">
                        {formatDateTime(appt.scheduled_at)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                      <div className="min-w-0">
                        <span className="inline-block rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                          {appt.vehicle.license_plate}
                        </span>
                        <p className="mt-1 truncate text-xs font-semibold text-slate-800">
                          {appt.vehicle.brand} {appt.vehicle.model}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <Link
                          href={`/customers/${appt.customer.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {appt.customer.full_name}
                        </Link>
                        <div>
                          <a
                            href={`tel:${appt.customer.phone}`}
                            className="inline-flex items-center gap-1 text-slate-600"
                          >
                            <Phone className="h-3 w-3" />
                            {appt.customer.phone}
                          </a>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-700">
                      {appt.service_request}
                    </p>

                    <div className="flex flex-wrap gap-2 border-t pt-3">
                      {canReceive ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setCheckingInAppt(appt)}
                          className="h-9 flex-1"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          Tiếp nhận xe
                        </Button>
                      ) : null}

                      {appt.status === "pending" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() =>
                            handleStatusChange(appt.id, "confirmed")
                          }
                          className="h-9"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Xác nhận
                        </Button>
                      ) : null}

                      {appt.repair_order ? (
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="h-9 flex-1"
                        >
                          <Link href={`/receptions/${appt.repair_order.id}`}>
                            <ExternalLink className="h-3.5 w-3.5" />
                            Xem hồ sơ {appt.repair_order.code}
                          </Link>
                        </Button>
                      ) : null}

                      {appt.status !== "checked_in" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEdit(appt)}
                          className="h-9"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Sửa
                        </Button>
                      ) : null}

                      {canReceive ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() =>
                            handleStatusChange(appt.id, "cancelled")
                          }
                          className="h-9 text-red-600 hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Hủy
                        </Button>
                      ) : null}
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
                  <TableHead>Mã hẹn &amp; Thời gian</TableHead>
                  <TableHead>Xe &amp; Khách hàng</TableHead>
                  <TableHead>Nhu cầu sửa chữa / bảo dưỡng</TableHead>
                  <TableHead className="text-center">Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((appt) => {
                  const meta = APPOINTMENT_STATUS_META[appt.status];
                  const canReceive =
                    appt.status === "pending" || appt.status === "confirmed";

                  return (
                    <TableRow key={appt.id}>
                      <TableCell className="whitespace-nowrap">
                        <p className="font-mono text-xs font-bold text-slate-800">
                          {appt.code}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDateTime(appt.scheduled_at)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                            {appt.vehicle.license_plate}
                          </span>
                          <span className="text-xs font-medium text-slate-700">
                            {appt.vehicle.brand} {appt.vehicle.model}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          <Link
                            href={`/customers/${appt.customer.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {appt.customer.full_name}
                          </Link>{" "}
                          • {appt.customer.phone}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-sm">
                        <p className="text-sm text-slate-800">
                          {appt.service_request}
                        </p>
                        {appt.notes ? (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {appt.notes}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {canReceive ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setCheckingInAppt(appt)}
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" />
                              Tiếp nhận
                            </Button>
                          ) : null}

                          {appt.status === "pending" ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPending}
                              onClick={() =>
                                handleStatusChange(appt.id, "confirmed")
                              }
                            >
                              Xác nhận
                            </Button>
                          ) : null}

                          {appt.repair_order ? (
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/receptions/${appt.repair_order.id}`}>
                                <ExternalLink className="h-3.5 w-3.5" />
                                {appt.repair_order.code}
                              </Link>
                            </Button>
                          ) : null}

                          {appt.status !== "checked_in" ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEdit(appt)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Sửa
                            </Button>
                          ) : null}

                          {canReceive ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPending}
                              onClick={() =>
                                handleStatusChange(appt.id, "cancelled")
                              }
                              className="text-red-600 hover:bg-red-50"
                            >
                              Hủy
                            </Button>
                          ) : null}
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

      {/* Dialog Đặt lịch / Sửa lịch hẹn */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Cập nhật lịch hẹn (${editing.code})`
                : "Đặt lịch hẹn sửa chữa / bảo dưỡng"}
            </DialogTitle>
            <DialogDescription>
              Chọn phương tiện từ hồ sơ đã lưu; hệ thống tự liên kết chủ xe tương ứng.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {serverError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="space-y-2 rounded-lg border bg-slate-50 p-3">
              <Label>
                Phương tiện đến hẹn <span className="text-red-500">*</span>
              </Label>
              <Input
                type="text"
                value={vehicleSearch}
                onChange={(e) => setVehicleSearch(e.target.value)}
                placeholder="Lọc nhanh biển số, tên hoặc SĐT khách..."
                className="bg-white"
              />
              <Controller
                control={form.control}
                name="vehicle_id"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="-- Chọn xe --" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredVehicles.map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.license_plate} — {v.brand} {v.model} ({v.customer.full_name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.vehicle_id ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.vehicle_id.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="scheduled_at">
                  Thời gian hẹn <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="scheduled_at"
                  type="datetime-local"
                  {...form.register("scheduled_at")}
                />
                {form.formState.errors.scheduled_at ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.scheduled_at.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Trạng thái lịch hẹn</Label>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn trạng thái" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Chờ xác nhận</SelectItem>
                        <SelectItem value="confirmed">Đã xác nhận</SelectItem>
                        <SelectItem value="cancelled">Đã hủy</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="service_request">
                Nhu cầu sửa chữa / bảo dưỡng{" "}
                <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="service_request"
                rows={2}
                placeholder="VD: Bảo dưỡng định kỳ 40.000 km, kiểm tra điều hòa không mát..."
                {...form.register("service_request")}
              />
              {form.formState.errors.service_request ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.service_request.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appt_notes">Ghi chú lịch hẹn</Label>
              <Input
                id="appt_notes"
                placeholder="VD: Khách hẹn giao xe trước 17h..."
                {...form.register("notes")}
              />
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
                  : "Tạo lịch hẹn"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ReceptionFormModal
        open={Boolean(checkingInAppt)}
        onClose={() => setCheckingInAppt(null)}
        vehicles={vehicles}
        fromAppointment={checkingInAppt}
      />
    </div>
  );
}
