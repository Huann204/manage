"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Car, ClipboardCheck, Phone } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { createReceptionAction } from "@/app/actions/receptions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { formatNumber, normalizeLicensePlate } from "@/lib/utils/format";
import {
  receptionFormSchema,
  type ReceptionFormValues,
} from "@/lib/validations/workshop";
import {
  FUEL_LEVELS,
  type AppointmentWithRelations,
  type VehicleWithCustomer,
} from "@/types/domain";

interface ReceptionFormModalProps {
  open: boolean;
  onClose: () => void;
  vehicles: VehicleWithCustomer[];
  fromAppointment?: AppointmentWithRelations | null;
}

export function ReceptionFormModal({
  open,
  onClose,
  vehicles,
  fromAppointment,
}: ReceptionFormModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<ReceptionFormValues>({
    resolver: zodResolver(receptionFormSchema),
    mode: "onBlur",
    defaultValues: {
      appointment_id: "",
      vehicle_id: "",
      odometer_km: "",
      fuel_level: "1/2",
      customer_request: "",
      initial_condition: "",
      notes: "",
    },
  });

  const selectedVehicleId = form.watch("vehicle_id");
  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    setVehicleFilter("");

    if (fromAppointment) {
      const matched = vehicles.find((v) => v.id === fromAppointment.vehicle_id);
      const odo = matched?.last_odometer_km ?? fromAppointment.vehicle.last_odometer_km;
      form.reset({
        appointment_id: fromAppointment.id,
        vehicle_id: fromAppointment.vehicle_id,
        odometer_km: odo !== null && odo !== undefined ? String(odo) : "",
        fuel_level: "1/2",
        customer_request: fromAppointment.service_request,
        initial_condition: "Ngoại quan bình thường, đủ giấy tờ xe",
        notes: fromAppointment.notes ?? "",
      });
    } else {
      const first = vehicles[0];
      form.reset({
        appointment_id: "",
        vehicle_id: first?.id ?? "",
        odometer_km:
          first?.last_odometer_km !== null && first?.last_odometer_km !== undefined
            ? String(first.last_odometer_km)
            : "",
        fuel_level: "1/2",
        customer_request: "",
        initial_condition: "",
        notes: "",
      });
    }
  }, [open, fromAppointment, vehicles, form]);

  const handleVehicleChange = (nextVehicleId: string) => {
    form.setValue("vehicle_id", nextVehicleId, { shouldValidate: true });
    const veh = vehicles.find((v) => v.id === nextVehicleId);
    if (veh && veh.last_odometer_km !== null) {
      form.setValue("odometer_km", String(veh.last_odometer_km), {
        shouldValidate: true,
      });
    }
  };

  const q = vehicleFilter.trim().toLowerCase();
  const qNorm = normalizeLicensePlate(vehicleFilter);
  const filteredVehicles = vehicles.filter((v) => {
    if (!q) return true;
    return (
      v.license_plate.toLowerCase().includes(q) ||
      (qNorm.length >= 2 && v.license_plate_norm.includes(qNorm)) ||
      v.customer.full_name.toLowerCase().includes(q) ||
      v.customer.phone.includes(q) ||
      `${v.brand} ${v.model}`.toLowerCase().includes(q)
    );
  });

  const onSubmit = (values: ReceptionFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = await createReceptionAction(values);
      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              form.setError(key as keyof ReceptionFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        toast.error(res.error);
        return;
      }

      onClose();
      toast.success(res.message ?? "Đã tiếp nhận xe vào xưởng.");
      router.push(`/receptions/${res.data.id}`);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {fromAppointment
              ? `Tiếp nhận xe từ Lịch hẹn (${fromAppointment.code})`
              : "Mở phiếu Tiếp nhận xe vào xưởng"}
          </DialogTitle>
          <DialogDescription>
            Tự động liên kết hồ sơ khách &amp; xe theo biển số, ghi nhận số ODO và tình trạng ban đầu.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {serverError ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {serverError}
            </div>
          ) : null}

          {fromAppointment ? (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-blue-900">
                  Lịch hẹn: {fromAppointment.code}
                </span>
                <Badge variant="outline" className="bg-white font-mono font-bold">
                  {fromAppointment.vehicle.license_plate}
                </Badge>
              </div>
              <p className="mt-1 text-slate-700">
                Xe: <strong>{fromAppointment.vehicle.brand} {fromAppointment.vehicle.model}</strong> •
                Chủ xe: <strong>{fromAppointment.customer.full_name}</strong> ({fromAppointment.customer.phone})
              </p>
            </div>
          ) : (
            <div className="space-y-2 rounded-lg border bg-slate-50 p-3">
              <Label>
                Chọn xe theo Biển số / Chủ xe <span className="text-red-500">*</span>
              </Label>
              <Input
                type="text"
                value={vehicleFilter}
                onChange={(e) => setVehicleFilter(e.target.value)}
                placeholder="Gõ nhanh biển số (VD: 30k12345), tên hoặc SĐT chủ xe..."
                className="bg-white"
              />
              <Controller
                control={form.control}
                name="vehicle_id"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={handleVehicleChange}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="-- Chọn xe vào xưởng --" />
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

              {selectedVehicle ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-white px-3 py-2 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Car className="h-3.5 w-3.5 text-slate-400" />
                    Chủ xe: <strong className="text-slate-900">{selectedVehicle.customer.full_name}</strong>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {selectedVehicle.customer.phone}
                    {selectedVehicle.last_odometer_km !== null
                      ? ` • ODO cũ: ${formatNumber(selectedVehicle.last_odometer_km)} km`
                      : ""}
                  </span>
                </div>
              ) : null}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="odometer_km">
                Số km hiện tại (ODO) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="odometer_km"
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="VD: 45500"
                {...form.register("odometer_km")}
              />
              {form.formState.errors.odometer_km ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.odometer_km.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Mức nhiên liệu khi nhận xe</Label>
              <Controller
                control={form.control}
                name="fuel_level"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn mức nhiên liệu" />
                    </SelectTrigger>
                    <SelectContent>
                      {FUEL_LEVELS.map((fl) => (
                        <SelectItem key={fl.value} value={fl.value}>
                          {fl.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="customer_request">
              Yêu cầu của khách hàng <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="customer_request"
              rows={2}
              placeholder="VD: Bảo dưỡng 40.000 km, kiểm tra tiếng kêu gầm trước..."
              {...form.register("customer_request")}
            />
            {form.formState.errors.customer_request ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.customer_request.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="initial_condition">
              Tình trạng xe ban đầu khi tiếp nhận{" "}
              <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="initial_condition"
              rows={2}
              placeholder="VD: Thân vỏ nguyên vẹn, trầy nhẹ cản trước bên phải, đủ giấy tờ & lốp dự phòng..."
              {...form.register("initial_condition")}
            />
            {form.formState.errors.initial_condition ? (
              <p className="text-xs text-red-600">
                {form.formState.errors.initial_condition.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reception_notes">Ghi chú thêm</Label>
            <Input
              id="reception_notes"
              placeholder="VD: Khách ngồi chờ lấy xe trong buổi sáng..."
              {...form.register("notes")}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={isPending}>
              <ClipboardCheck className="h-4 w-4" />
              {isPending ? "Đang mở hồ sơ..." : "Xác nhận tiếp nhận xe"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
