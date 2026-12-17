"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Car,
  Eye,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createCustomerAction,
  updateCustomerAction,
} from "@/app/actions/customers";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/utils/format";
import {
  customerFormSchema,
  type CustomerFormValues,
} from "@/lib/validations/foundation";
import type { CustomerListItem } from "@/types/domain";

interface CustomersClientProps {
  initialCustomers: CustomerListItem[];
  canManage?: boolean;
}

const EMPTY_VALUES: CustomerFormValues = {
  full_name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
};

export function CustomersClient({
  initialCustomers,
  canManage = true,
}: CustomersClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerListItem | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    mode: "onBlur",
    defaultValues: EMPTY_VALUES,
  });

  const normalizedQuery = search.trim().toLowerCase();
  const normalizedPlateQuery = normalizedQuery.replace(/[\s\-._]/g, "");

  const filteredCustomers = initialCustomers.filter((c) => {
    if (!normalizedQuery) return true;
    const matchCustomer =
      c.full_name.toLowerCase().includes(normalizedQuery) ||
      c.phone.toLowerCase().includes(normalizedQuery) ||
      c.code.toLowerCase().includes(normalizedQuery) ||
      (c.address ?? "").toLowerCase().includes(normalizedQuery);
    if (matchCustomer) return true;

    return c.vehicles.some((v) => {
      const normPlate = v.license_plate.replace(/[\s\-._]/g, "").toLowerCase();
      return (
        v.license_plate.toLowerCase().includes(normalizedQuery) ||
        (normalizedPlateQuery.length >= 2 &&
          normPlate.includes(normalizedPlateQuery)) ||
        v.brand.toLowerCase().includes(normalizedQuery) ||
        v.model.toLowerCase().includes(normalizedQuery)
      );
    });
  });

  const openCreateModal = () => {
    setEditing(null);
    setServerError(null);
    form.reset(EMPTY_VALUES);
    setModalOpen(true);
  };

  const openEditModal = (customer: CustomerListItem) => {
    setEditing(customer);
    setServerError(null);
    form.reset({
      full_name: customer.full_name,
      phone: customer.phone,
      email: customer.email ?? "",
      address: customer.address ?? "",
      notes: customer.notes ?? "",
    });
    setModalOpen(true);
  };

  const onSubmit = (values: CustomerFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = editing
        ? await updateCustomerAction(editing.id, values)
        : await createCustomerAction(values);

      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (key in EMPTY_VALUES && messages[0]) {
              form.setError(key as keyof CustomerFormValues, {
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
      toast.success(res.message ?? "Đã lưu thông tin khách hàng.");
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Hồ sơ Khách hàng
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Quản lý liên hệ và danh sách xe của từng khách hàng ({initialCustomers.length} khách).
          </p>
        </div>

        {canManage ? (
          <Button
            type="button"
            onClick={openCreateModal}
            className="h-10 w-full sm:h-9 sm:w-auto"
          >
            <UserPlus className="h-4 w-4" />
            Thêm khách hàng
          </Button>
        ) : null}
      </div>

      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, SĐT, mã KH hoặc biển số xe..."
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
        </CardContent>
      </Card>

      {filteredCustomers.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <Users className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Không tìm thấy khách hàng phù hợp
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Thử từ khóa khác hoặc bấm &ldquo;Thêm khách hàng&rdquo; để tạo hồ sơ mới.
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Giao diện thẻ gọn gàng cho điện thoại */}
          <div className="space-y-3 md:hidden">
            {filteredCustomers.map((customer) => (
              <Card key={customer.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="rounded bg-blue-50 font-mono text-[11px] font-bold text-blue-700"
                        >
                          {customer.code}
                        </Badge>
                        <Link
                          href={`/customers/${customer.id}`}
                          className="truncate text-base font-bold text-slate-900 hover:text-primary"
                        >
                          {customer.full_name}
                        </Link>
                      </div>
                      <a
                        href={`tel:${customer.phone}`}
                        className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {customer.phone}
                      </a>
                    </div>
                  </div>

                  {customer.address ? (
                    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{customer.address}</span>
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-1.5">
                    {customer.vehicles.length === 0 ? (
                      <span className="text-xs italic text-slate-400">
                        Chưa đăng ký xe
                      </span>
                    ) : (
                      customer.vehicles.map((v) => (
                        <Badge
                          key={v.id}
                          variant="outline"
                          className="rounded-md bg-slate-50 px-2 py-0.5 font-normal"
                        >
                          <Car className="h-3 w-3 text-slate-400" />
                          <span className="font-mono font-bold">
                            {v.license_plate}
                          </span>
                          <span className="text-slate-500">({v.brand})</span>
                        </Badge>
                      ))
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t pt-3">
                    <Button variant="outline" asChild className="h-9">
                      <Link href={`/customers/${customer.id}`}>
                        <Eye className="h-3.5 w-3.5" />
                        Chi tiết
                      </Link>
                    </Button>
                    {canManage ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openEditModal(customer)}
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

          {/* Giao diện bảng cho máy tính / tablet ngang */}
          <Card className="hidden overflow-hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã KH</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Liên hệ</TableHead>
                  <TableHead>Xe đang sở hữu</TableHead>
                  <TableHead>Cập nhật</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-slate-600">
                      {customer.code}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/customers/${customer.id}`}
                        className="font-semibold text-slate-900 hover:text-primary hover:underline"
                      >
                        {customer.full_name}
                      </Link>
                      {customer.notes ? (
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                          {customer.notes}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 font-medium text-slate-800">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {customer.phone}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {customer.address ?? "Chưa cập nhật địa chỉ"}
                      </p>
                    </TableCell>
                    <TableCell>
                      {customer.vehicles.length === 0 ? (
                        <span className="text-xs italic text-slate-400">
                          Chưa có xe
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {customer.vehicles.map((v) => (
                            <Badge
                              key={v.id}
                              variant="outline"
                              className="rounded-md bg-slate-50 px-2 py-0.5 font-normal"
                              title={`${v.brand} ${v.model}`}
                            >
                              <Car className="h-3 w-3 text-slate-400" />
                              <span className="font-mono font-bold">
                                {v.license_plate}
                              </span>
                              <span className="text-slate-500">({v.brand})</span>
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(customer.updated_at)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/customers/${customer.id}`}>
                            <Eye className="h-3.5 w-3.5" />
                            Chi tiết
                          </Link>
                        </Button>
                        {canManage ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(customer)}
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

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Cập nhật khách hàng (${editing.code})`
                : "Thêm khách hàng mới"}
            </DialogTitle>
            <DialogDescription>
              Thông tin khách hàng được dùng chung cho lịch hẹn, tiếp nhận xe và công nợ.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {serverError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">
                  Họ và tên <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="full_name"
                  placeholder="VD: Nguyễn Văn A"
                  {...form.register("full_name")}
                />
                {form.formState.errors.full_name ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.full_name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">
                  Số điện thoại <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="VD: 0901234567"
                  {...form.register("phone")}
                />
                {form.formState.errors.phone ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.phone.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  placeholder="khachhang@email.com"
                  {...form.register("email")}
                />
                {form.formState.errors.email ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address">Địa chỉ</Label>
                <Input
                  id="address"
                  placeholder="Số nhà, đường, quận/huyện..."
                  {...form.register("address")}
                />
                {form.formState.errors.address ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.address.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Ghi chú chăm sóc khách hàng</Label>
              <Textarea
                id="notes"
                rows={2}
                placeholder="Ví dụ: Khách công ty, yêu cầu xuất phiếu thanh toán chi tiết..."
                {...form.register("notes")}
              />
              {form.formState.errors.notes ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.notes.message}
                </p>
              ) : null}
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
                  : "Tạo khách hàng"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
