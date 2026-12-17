"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Car } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createVehicleAction,
  updateVehicleAction,
} from "@/app/actions/vehicles";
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
import {
  vehicleFormSchema,
  type VehicleFormValues,
} from "@/lib/validations/foundation";
import { POPULAR_CAR_BRANDS, type Vehicle } from "@/types/domain";

export interface CustomerOption {
  id: string;
  code: string;
  full_name: string;
  phone: string;
}

interface VehicleFormModalProps {
  open: boolean;
  onClose: () => void;
  customers: CustomerOption[];
  lockedCustomerId?: string;
  editingVehicle?: Vehicle | null;
}

export function VehicleFormModal({
  open,
  onClose,
  customers,
  lockedCustomerId,
  editingVehicle,
}: VehicleFormModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [customerFilter, setCustomerFilter] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    mode: "onBlur",
    defaultValues: {
      customer_id: lockedCustomerId ?? "",
      license_plate: "",
      brand: "Toyota",
      model: "",
      year: "",
      color: "",
      vin: "",
      last_odometer_km: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    setCustomerFilter("");

    if (editingVehicle) {
      form.reset({
        customer_id: editingVehicle.customer_id,
        license_plate: editingVehicle.license_plate,
        brand: editingVehicle.brand,
        model: editingVehicle.model,
        year: editingVehicle.year !== null ? String(editingVehicle.year) : "",
        color: editingVehicle.color ?? "",
        vin: editingVehicle.vin ?? "",
        last_odometer_km:
          editingVehicle.last_odometer_km !== null
            ? String(editingVehicle.last_odometer_km)
            : "",
        notes: editingVehicle.notes ?? "",
      });
    } else {
      form.reset({
        customer_id: lockedCustomerId ?? customers[0]?.id ?? "",
        license_plate: "",
        brand: "Toyota",
        model: "",
        year: "",
        color: "",
        vin: "",
        last_odometer_km: "",
        notes: "",
      });
    }
  }, [open, editingVehicle, lockedCustomerId, customers, form]);

  const filteredCustomers = customers.filter((c) => {
    const q = customerFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  const onSubmit = (values: VehicleFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = editingVehicle
        ? await updateVehicleAction(editingVehicle.id, values)
        : await createVehicleAction(values);

      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              form.setError(key as keyof VehicleFormValues, {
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
      toast.success(res.message ?? "Đã lưu thông tin phương tiện.");
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editingVehicle
              ? `Cập nhật thông tin xe (${editingVehicle.license_plate})`
              : "Đăng ký phương tiện mới"}
          </DialogTitle>
          <DialogDescription>
            Biển số được tự động chuẩn hóa để tra cứu nhanh và tránh nhập trùng.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {serverError ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {serverError}
            </div>
          ) : null}

          {!lockedCustomerId ? (
            <div className="space-y-2 rounded-lg border bg-slate-50 p-3">
              <Label>
                Chủ sở hữu xe <span className="text-red-500">*</span>
              </Label>
              <Input
                type="text"
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                placeholder="Lọc nhanh chủ xe theo tên hoặc SĐT..."
                className="h-8 bg-white text-xs"
              />
              <Controller
                control={form.control}
                name="customer_id"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="-- Chọn khách hàng --" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredCustomers.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.code} - {c.full_name} ({c.phone})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.customer_id ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.customer_id.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="license_plate">
                Biển số xe <span className="text-red-500">*</span>
              </Label>
              <Input
                id="license_plate"
                placeholder="VD: 30K-123.45"
                className="font-mono uppercase"
                {...form.register("license_plate")}
              />
              {form.formState.errors.license_plate ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.license_plate.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="brand">
                Hãng xe <span className="text-red-500">*</span>
              </Label>
              <Input
                id="brand"
                list="car-brands-list"
                placeholder="VD: Toyota"
                {...form.register("brand")}
              />
              <datalist id="car-brands-list">
                {POPULAR_CAR_BRANDS.map((brand) => (
                  <option key={brand} value={brand} />
                ))}
              </datalist>
              {form.formState.errors.brand ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.brand.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="model">
                Dòng xe <span className="text-red-500">*</span>
              </Label>
              <Input
                id="model"
                placeholder="VD: Vios G, CX-5..."
                {...form.register("model")}
              />
              {form.formState.errors.model ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.model.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="year">Năm sản xuất</Label>
              <Input
                id="year"
                type="number"
                min={1980}
                max={2035}
                placeholder="VD: 2022"
                {...form.register("year")}
              />
              {form.formState.errors.year ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.year.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="color">Màu sắc</Label>
              <Input
                id="color"
                placeholder="VD: Trắng, Đen..."
                {...form.register("color")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="last_odometer_km">Số km gần nhất (ODO)</Label>
              <Input
                id="last_odometer_km"
                type="number"
                min={0}
                placeholder="VD: 45000"
                {...form.register("last_odometer_km")}
              />
              {form.formState.errors.last_odometer_km ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.last_odometer_km.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vin">Số khung (VIN)</Label>
            <Input
              id="vin"
              placeholder="Nhập số khung 17 ký tự (nếu có)"
              className="font-mono uppercase"
              {...form.register("vin")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vehicle_notes">Ghi chú kỹ thuật của xe</Label>
            <Textarea
              id="vehicle_notes"
              rows={2}
              placeholder="Ví dụ: Đã thay ắc quy tháng 6, lưu ý kiểm tra lốp..."
              {...form.register("notes")}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={isPending}>
              <Car className="h-4 w-4" />
              {isPending
                ? "Đang lưu..."
                : editingVehicle
                ? "Cập nhật xe"
                : "Thêm phương tiện"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
