"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  Gauge,
  Phone,
  Plus,
  Search,
  Wrench,
  X,
} from "lucide-react";
import { ReceptionFormModal } from "@/components/receptions/ReceptionFormModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  formatDateTime,
  formatNumber,
  normalizeLicensePlate,
} from "@/lib/utils/format";
import {
  REPAIR_ORDER_STATUS_META,
  type RepairOrderStatus,
  type RepairOrderWithRelations,
  type VehicleWithCustomer,
} from "@/types/domain";

interface ReceptionsClientProps {
  initialOrders: RepairOrderWithRelations[];
  vehicles: VehicleWithCustomer[];
  canManage?: boolean;
}

export function ReceptionsClient({
  initialOrders,
  vehicles,
  canManage = true,
}: ReceptionsClientProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RepairOrderStatus | "ALL">(
    "ALL"
  );
  const [modalOpen, setModalOpen] = useState(false);

  const q = search.trim().toLowerCase();
  const qPlate = normalizeLicensePlate(search);

  const filtered = initialOrders.filter((ro) => {
    if (statusFilter !== "ALL" && ro.status !== statusFilter) return false;
    if (!q) return true;
    return (
      ro.code.toLowerCase().includes(q) ||
      ro.customer_request.toLowerCase().includes(q) ||
      ro.customer.full_name.toLowerCase().includes(q) ||
      ro.customer.phone.includes(q) ||
      ro.vehicle.license_plate.toLowerCase().includes(q) ||
      (qPlate.length >= 2 &&
        normalizeLicensePlate(ro.vehicle.license_plate).includes(qPlate)) ||
      `${ro.vehicle.brand} ${ro.vehicle.model}`.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Tiếp nhận &amp; Kiểm tra xe
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Quản lý hồ sơ từng lượt xe vào xưởng, ghi nhận hiện trạng và kết quả kiểm tra ({initialOrders.length} hồ sơ).
          </p>
        </div>

        {canManage ? (
          <Button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-10 w-full sm:h-9 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Tiếp nhận xe mới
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
              placeholder="Tìm mã hồ sơ, biển số, tên/SĐT khách hoặc yêu cầu..."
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
              setStatusFilter(v as RepairOrderStatus | "ALL")
            }
          >
            <SelectTrigger className="sm:w-52">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="received">Mới tiếp nhận</SelectItem>
              <SelectItem value="inspecting">Đang kiểm tra</SelectItem>
              <SelectItem value="quoted">Đã lập báo giá</SelectItem>
              <SelectItem value="repairing">Đang sửa chữa</SelectItem>
              <SelectItem value="delivered">Đã bàn giao</SelectItem>
              <SelectItem value="cancelled">Đã hủy</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <ClipboardCheck className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Không tìm thấy hồ sơ lượt xe nào
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((ro) => {
              const meta = REPAIR_ORDER_STATUS_META[ro.status];
              return (
                <Card key={ro.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/receptions/${ro.id}`}
                          className="font-mono text-xs font-bold text-primary hover:underline"
                        >
                          {ro.code}
                        </Link>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {formatDateTime(ro.received_at)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                      <div>
                        <span className="inline-block rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                          {ro.vehicle.license_plate}
                        </span>
                        <p className="mt-1 text-xs font-semibold text-slate-800">
                          {ro.vehicle.brand} {ro.vehicle.model}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <Link
                          href={`/customers/${ro.customer.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {ro.customer.full_name}
                        </Link>
                        <div>
                          <a
                            href={`tel:${ro.customer.phone}`}
                            className="inline-flex items-center gap-1 text-slate-600"
                          >
                            <Phone className="h-3 w-3" />
                            {ro.customer.phone}
                          </a>
                        </div>
                      </div>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-700">
                      {ro.customer_request}
                    </p>

                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Gauge className="h-3.5 w-3.5" />
                        {formatNumber(ro.odometer_km)} km • Xăng {ro.fuel_level}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <Wrench className="h-3.5 w-3.5 text-slate-400" />
                        {ro.inspection_count} hạng mục KT
                      </span>
                    </div>

                    <Button asChild className="h-9 w-full">
                      <Link href={`/receptions/${ro.id}`}>
                        Mở hồ sơ &amp; Kiểm tra xe
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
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
                  <TableHead>Mã hồ sơ &amp; Tiếp nhận</TableHead>
                  <TableHead>Xe &amp; Chủ sở hữu</TableHead>
                  <TableHead>Yêu cầu của khách</TableHead>
                  <TableHead className="text-center">Kiểm tra</TableHead>
                  <TableHead className="text-center">Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((ro) => {
                  const meta = REPAIR_ORDER_STATUS_META[ro.status];
                  return (
                    <TableRow key={ro.id}>
                      <TableCell className="whitespace-nowrap">
                        <Link
                          href={`/receptions/${ro.id}`}
                          className="font-mono text-xs font-bold text-primary hover:underline"
                        >
                          {ro.code}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDateTime(ro.received_at)}
                        </p>
                        {ro.appointment ? (
                          <span className="mt-0.5 inline-block text-[11px] text-blue-600">
                            Từ hẹn {ro.appointment.code}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                            {ro.vehicle.license_plate}
                          </span>
                          <span className="text-xs font-medium text-slate-700">
                            {ro.vehicle.brand} {ro.vehicle.model}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          <Link
                            href={`/customers/${ro.customer.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {ro.customer.full_name}
                          </Link>{" "}
                          • ODO {formatNumber(ro.odometer_km)} km
                        </p>
                      </TableCell>
                      <TableCell className="max-w-sm">
                        <p className="line-clamp-2 text-sm text-slate-800">
                          {ro.customer_request}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center text-xs font-semibold text-slate-700">
                        {ro.inspection_count} phát hiện
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/receptions/${ro.id}`}>
                            Chi tiết &amp; Kiểm tra
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      <ReceptionFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        vehicles={vehicles}
      />
    </div>
  );
}
