"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Car,
  Eye,
  History,
  Pencil,
  Phone,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import {
  VehicleFormModal,
  type CustomerOption,
} from "@/components/vehicles/VehicleFormModal";
import {
  formatDateTime,
  formatNumber,
  normalizeLicensePlate,
} from "@/lib/utils/format";
import {
  REPAIR_ORDER_STATUS_META,
  type RepairOrderWithRelations,
  type VehicleWithCustomer,
} from "@/types/domain";

interface VehiclesClientProps {
  initialVehicles: VehicleWithCustomer[];
  customers: CustomerOption[];
  repairOrders: RepairOrderWithRelations[];
  canManage?: boolean;
}

export function VehiclesClient({
  initialVehicles,
  customers,
  repairOrders,
  canManage = true,
}: VehiclesClientProps) {
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<VehicleWithCustomer | null>(null);
  const [inspecting, setInspecting] = useState<VehicleWithCustomer | null>(null);

  const uniqueBrands = Array.from(
    new Set(initialVehicles.map((v) => v.brand))
  ).sort((a, b) => a.localeCompare(b));

  const q = search.trim().toLowerCase();
  const qPlate = normalizeLicensePlate(search);

  const filtered = initialVehicles.filter((v) => {
    if (brandFilter !== "ALL" && v.brand !== brandFilter) return false;
    if (!q) return true;
    return (
      v.license_plate.toLowerCase().includes(q) ||
      (qPlate.length >= 2 && v.license_plate_norm.includes(qPlate)) ||
      v.brand.toLowerCase().includes(q) ||
      v.model.toLowerCase().includes(q) ||
      (v.vin ?? "").toLowerCase().includes(q) ||
      v.customer.full_name.toLowerCase().includes(q) ||
      v.customer.phone.includes(q)
    );
  });

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (vehicle: VehicleWithCustomer) => {
    setEditing(vehicle);
    setModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Quản lý Phương tiện (Xe)
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Tra cứu nhanh biển số, liên kết chủ xe và lịch sử bảo dưỡng ({initialVehicles.length} xe).
          </p>
        </div>

        {canManage ? (
          <Button
            type="button"
            onClick={openCreate}
            className="h-10 w-full sm:h-9 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Thêm phương tiện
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
              placeholder="Nhập biển số (VD: 30k12345), dòng xe, chủ xe..."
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

          <Select value={brandFilter} onValueChange={setBrandFilter}>
            <SelectTrigger className="sm:w-52">
              <SelectValue placeholder="Tất cả hãng xe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả hãng xe</SelectItem>
              {uniqueBrands.map((brand) => (
                <SelectItem key={brand} value={brand}>
                  {brand}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <Car className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Không tìm thấy phương tiện nào khớp bộ lọc
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Bạn có thể bấm &ldquo;Thêm phương tiện&rdquo; để đăng ký xe mới cho khách hàng.
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Danh sách Thẻ cho điện thoại */}
          <div className="space-y-3 md:hidden">
            {filtered.map((vehicle) => (
              <Card key={vehicle.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block rounded border border-slate-300 bg-slate-50 px-2.5 py-0.5 font-mono text-sm font-bold text-slate-900">
                      {vehicle.license_plate}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {vehicle.last_odometer_km !== null
                        ? `ODO: ${formatNumber(vehicle.last_odometer_km)} km`
                        : "Chưa rõ ODO"}
                    </span>
                  </div>

                  <div>
                    <p className="text-base font-bold text-slate-900">
                      {vehicle.brand} {vehicle.model}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {vehicle.year ? `Đời ${vehicle.year}` : "Chưa rõ đời"}
                      {vehicle.color ? ` • Màu ${vehicle.color}` : ""}
                    </p>
                    {vehicle.vin ? (
                      <p className="mt-1 break-all font-mono text-[11px] text-slate-500">
                        VIN: {vehicle.vin}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <Link
                      href={`/customers/${vehicle.customer.id}`}
                      className="truncate font-semibold text-primary hover:underline"
                    >
                      {vehicle.customer.full_name}
                    </Link>
                    <a
                      href={`tel:${vehicle.customer.phone}`}
                      className="inline-flex shrink-0 items-center gap-1 font-medium text-slate-700"
                    >
                      <Phone className="h-3 w-3 text-slate-400" />
                      {vehicle.customer.phone}
                    </a>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setInspecting(vehicle)}
                      className="h-9"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Hồ sơ xe
                    </Button>
                    {canManage ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openEdit(vehicle)}
                        className="h-9"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                    ) : null}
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
                  <TableHead>Biển số</TableHead>
                  <TableHead>Hãng &amp; Dòng xe</TableHead>
                  <TableHead>Chủ sở hữu</TableHead>
                  <TableHead>Số khung (VIN)</TableHead>
                  <TableHead className="text-right">ODO gần nhất</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((vehicle) => (
                  <TableRow key={vehicle.id}>
                    <TableCell className="whitespace-nowrap">
                      <span className="inline-block rounded border border-slate-300 bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-bold text-slate-900">
                        {vehicle.license_plate}
                      </span>
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-slate-900">
                        {vehicle.brand} {vehicle.model}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {vehicle.year ? `Đời ${vehicle.year}` : "Chưa rõ đời"}
                        {vehicle.color ? ` • Màu ${vehicle.color}` : ""}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/customers/${vehicle.customer.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {vehicle.customer.full_name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {vehicle.customer.code} • {vehicle.customer.phone}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-600">
                      {vehicle.vin ?? "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-xs font-medium text-slate-700">
                      {vehicle.last_odometer_km !== null
                        ? `${formatNumber(vehicle.last_odometer_km)} km`
                        : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setInspecting(vehicle)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Hồ sơ xe
                        </Button>
                        {canManage ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(vehicle)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Sửa
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      <VehicleFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        customers={customers}
        editingVehicle={editing}
      />

      <Dialog
        open={Boolean(inspecting)}
        onOpenChange={(next) => !next && setInspecting(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {inspecting
                ? `Hồ sơ phương tiện: ${inspecting.license_plate}`
                : "Hồ sơ phương tiện"}
            </DialogTitle>
            <DialogDescription>
              {inspecting
                ? `${inspecting.brand} ${inspecting.model} • Chủ xe: ${inspecting.customer.full_name}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {inspecting ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 rounded-lg border bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Biển số</p>
                  <p className="font-mono font-bold text-slate-900">
                    {inspecting.license_plate}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Chủ xe</p>
                  <Link
                    href={`/customers/${inspecting.customer.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {inspecting.customer.full_name} ({inspecting.customer.phone})
                  </Link>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Hãng / Dòng / Đời
                  </p>
                  <p className="font-medium text-slate-800">
                    {inspecting.brand} {inspecting.model}{" "}
                    {inspecting.year ? `(${inspecting.year})` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">ODO gần nhất</p>
                  <p className="font-medium text-slate-800">
                    {inspecting.last_odometer_km !== null
                      ? `${formatNumber(inspecting.last_odometer_km)} km`
                      : "Chưa ghi nhận"}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Số khung (VIN)</p>
                  <p className="break-all font-mono text-xs text-slate-800">
                    {inspecting.vin ?? "Chưa cập nhật"}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">
                    Ghi chú kỹ thuật
                  </p>
                  <p className="text-xs text-slate-700">
                    {inspecting.notes ?? "Không có ghi chú."}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-dashed border-slate-300 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <History className="h-4 w-4 text-slate-400" />
                  Lịch sử các lần vào xưởng của xe {inspecting.license_plate}
                </div>
                {(() => {
                  const vehicleHistory = repairOrders.filter(
                    (ro) => ro.vehicle_id === inspecting.id
                  );
                  if (vehicleHistory.length === 0) {
                    return (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Xe này chưa có lượt tiếp nhận / sửa chữa nào được ghi nhận.
                      </p>
                    );
                  }
                  return (
                    <div className="mt-3 space-y-2">
                      {vehicleHistory.map((ro) => {
                        const meta = REPAIR_ORDER_STATUS_META[ro.status];
                        return (
                          <Link
                            key={ro.id}
                            href={`/receptions/${ro.id}`}
                            className="flex items-center justify-between gap-2 rounded-md border bg-slate-50 px-3 py-2 text-xs hover:border-blue-300 hover:bg-blue-50/40"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-primary">
                                  {ro.code}
                                </span>
                                <Badge variant={meta.variant}>
                                  {meta.label}
                                </Badge>
                              </div>
                              <p className="mt-1 line-clamp-1 text-slate-700">
                                {ro.customer_request}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatDateTime(ro.received_at)} • ODO{" "}
                                {formatNumber(ro.odometer_km)} km
                              </p>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary" />
                          </Link>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
