"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Car,
  History,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VehicleFormModal } from "@/components/vehicles/VehicleFormModal";
import { formatDateTime, formatNumber } from "@/lib/utils/format";
import {
  REPAIR_ORDER_STATUS_META,
  type CustomerWithVehicles,
  type RepairOrderWithRelations,
  type Vehicle,
} from "@/types/domain";

interface CustomerDetailClientProps {
  customer: CustomerWithVehicles;
  repairOrders: RepairOrderWithRelations[];
}

export function CustomerDetailClient({
  customer,
  repairOrders,
}: CustomerDetailClientProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setModalOpen(true);
  };

  const openEditVehicle = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" asChild className="shrink-0">
            <Link href="/customers" title="Quay lại danh sách khách hàng">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="rounded bg-blue-50 font-mono font-bold text-blue-700 hover:bg-blue-50">
                {customer.code}
              </Badge>
              <h2 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
                {customer.full_name}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Hồ sơ khách hàng &amp; danh sách phương tiện thuộc sở hữu
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={openAddVehicle}
          className="h-10 w-full sm:h-9 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Thêm xe cho khách này
        </Button>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
            <CardTitle className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Thông tin liên hệ
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-4 pt-0 sm:p-5 sm:pt-0">
            <dl className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Số điện thoại
                  </dt>
                  <dd>
                    <a
                      href={`tel:${customer.phone}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {customer.phone}
                    </a>
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="truncate text-slate-800">
                    {customer.email ? (
                      <a
                        href={`mailto:${customer.email}`}
                        className="hover:underline"
                      >
                        {customer.email}
                      </a>
                    ) : (
                      "Chưa cập nhật"
                    )}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs text-muted-foreground">Địa chỉ</dt>
                  <dd className="text-slate-800">
                    {customer.address ?? "Chưa cập nhật"}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <p className="font-semibold text-slate-700">Ghi chú:</p>
              <p className="mt-1">
                {customer.notes ?? "Không có ghi chú đặc biệt."}
              </p>
              <p className="mt-2 text-[11px] text-slate-400">
                Cập nhật lần cuối: {formatDateTime(customer.updated_at)}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 sm:space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
              <CardTitle>
                Danh sách xe sở hữu ({customer.vehicles.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
              {customer.vehicles.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                  <Car className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    Khách hàng chưa có xe nào trong hồ sơ
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={openAddVehicle}
                    className="mt-3"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Đăng ký xe ngay
                  </Button>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {customer.vehicles.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-sm font-bold text-slate-900">
                            {v.license_plate}
                          </span>
                          <p className="mt-2 font-semibold text-slate-900">
                            {v.brand} {v.model}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditVehicle(v)}
                        >
                          <Pencil className="h-3 w-3" />
                          Sửa
                        </Button>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                        <span>Năm SX: {v.year ?? "—"}</span>
                        <span>Màu: {v.color ?? "—"}</span>
                        <span className="col-span-2">
                          ODO gần nhất:{" "}
                          <strong>
                            {v.last_odometer_km !== null
                              ? `${formatNumber(v.last_odometer_km)} km`
                              : "Chưa ghi nhận"}
                          </strong>
                        </span>
                        {v.vin ? (
                          <span className="col-span-2 break-all font-mono text-[11px] text-slate-500">
                            VIN: {v.vin}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-slate-400" />
                <CardTitle className="text-sm sm:text-base">
                  Lịch sử sửa chữa &amp; Hồ sơ vào xưởng ({repairOrders.length})
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
              {repairOrders.length === 0 ? (
                <div className="rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                  Khách hàng <strong>{customer.full_name}</strong> chưa có lượt
                  vào xưởng nào. Khi tiếp nhận xe, các hồ sơ sửa chữa sẽ hiển
                  thị tại đây.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {repairOrders.map((ro) => {
                    const meta = REPAIR_ORDER_STATUS_META[ro.status];
                    return (
                      <Link
                        key={ro.id}
                        href={`/receptions/${ro.id}`}
                        className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 transition hover:border-blue-300 hover:bg-blue-50/30 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-primary">
                              {ro.code}
                            </span>
                            <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800">
                              {ro.vehicle.license_plate}
                            </span>
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                          </div>
                          <p className="line-clamp-1 text-xs text-slate-700">
                            {ro.customer_request}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Tiếp nhận: {formatDateTime(ro.received_at)} • ODO{" "}
                            {formatNumber(ro.odometer_km)} km
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                          Xem hồ sơ
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <VehicleFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        customers={[
          {
            id: customer.id,
            code: customer.code,
            full_name: customer.full_name,
            phone: customer.phone,
          },
        ]}
        lockedCustomerId={customer.id}
        editingVehicle={editingVehicle}
      />
    </div>
  );
}
