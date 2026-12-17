"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CreditCard,
  FileSpreadsheet,
  Plus,
  Receipt,
  Trash2,
  Wallet,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  deletePaymentAction,
  recordPaymentAction,
} from "@/app/actions/finance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { cn } from "@/lib/utils";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import {
  paymentFormSchema,
  type PaymentFormValues,
} from "@/lib/validations/workshop";
import {
  PAYMENT_KIND_META,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  type Payment,
  type RepairOrderDetail,
} from "@/types/domain";

interface PaymentWorkspaceProps {
  detail: RepairOrderDetail;
  payments: Payment[];
  canManageFinance?: boolean;
}

function toLocalDateTimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PaymentWorkspace({
  detail,
  payments,
  canManageFinance = true,
}: PaymentWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const totalAmount = Number(detail.total_amount);
  const paidAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const remainingAmount = Math.max(0, totalAmount - paidAmount);
  const paymentMeta = PAYMENT_STATUS_META[detail.payment_status];

  const canPay =
    detail.status !== "cancelled" && totalAmount > 0 && remainingAmount > 0;

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    mode: "onBlur",
    defaultValues: {
      amount: remainingAmount > 0 ? String(remainingAmount) : "",
      payment_method: "bank_transfer",
      payment_kind: paidAmount === 0 ? "deposit" : "final",
      payment_date: toLocalDateTimeInput(new Date()),
      notes: "",
    },
  });

  const openPaymentModal = () => {
    setServerError(null);
    form.reset({
      amount: remainingAmount > 0 ? String(remainingAmount) : "",
      payment_method: "bank_transfer",
      payment_kind: paidAmount === 0 && remainingAmount > 0 ? "final" : "final",
      payment_date: toLocalDateTimeInput(new Date()),
      notes: "",
    });
    setModalOpen(true);
  };

  const onSubmitPayment = (values: PaymentFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const res = await recordPaymentAction({
        repair_order_id: detail.id,
        amount: Number(values.amount),
        payment_method: values.payment_method,
        payment_kind: values.payment_kind,
        payment_date: values.payment_date,
        notes: values.notes,
      });

      if (!res.ok) {
        setServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              form.setError(key as keyof PaymentFormValues, {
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
      toast.success(res.message ?? "Đã ghi nhận thanh toán.");
      router.refresh();
    });
  };

  const handleDeletePayment = (paymentId: string, code: string) => {
    startTransition(async () => {
      const res = await deletePaymentAction(paymentId);
      if (res.ok) {
        toast.success(
          res.message ?? `Đã hủy phiếu thanh toán ${code}.`
        );
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <section id="payments" className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
              <Wallet className="h-5 w-5 text-primary" />
              Thanh toán &amp; Công nợ hồ sơ
            </h3>
            <Badge variant={paymentMeta.variant}>{paymentMeta.label}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Hỗ trợ đặt cọc, trả nhiều lần, tự động ghi nhận vào Sổ quỹ thu và xuất phiếu thanh toán Excel (.xlsx).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManageFinance && (totalAmount > 0 || payments.length > 0) ? (
            <Button variant="outline" asChild className="h-10 sm:h-9">
              <a href={`/api/export/payment/${detail.id}`}>
                <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                Xuất phiếu thanh toán
              </a>
            </Button>
          ) : null}

          {canManageFinance && canPay ? (
            <Button
              type="button"
              onClick={openPaymentModal}
              className="h-10 sm:h-9"
            >
              <Plus className="h-4 w-4" />
              Ghi nhận thanh toán
            </Button>
          ) : null}
        </div>
      </div>

      {/* 3 ô tổng hợp công nợ hồ sơ */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-muted-foreground">
            Tổng phải thanh toán (Đã duyệt)
          </p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            {formatCurrency(totalAmount)}
          </p>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3">
          <p className="text-xs font-medium text-emerald-700">
            Đã thanh toán ({payments.length} đợt)
          </p>
          <p className="mt-1 text-lg font-bold tabular-nums text-emerald-700">
            {formatCurrency(paidAmount)}
          </p>
        </div>

        <div
          className={cn(
            "rounded-lg border px-4 py-3",
            remainingAmount > 0
              ? "border-red-200 bg-red-50/70"
              : "border-slate-200 bg-slate-50/80"
          )}
        >
          <p
            className={cn(
              "text-xs font-medium",
              remainingAmount > 0 ? "text-red-700" : "text-muted-foreground"
            )}
          >
            Còn phải thu (Công nợ)
          </p>
          <p
            className={cn(
              "mt-1 text-lg font-bold tabular-nums",
              remainingAmount > 0 ? "text-red-700" : "text-emerald-700"
            )}
          >
            {formatCurrency(remainingAmount)}
          </p>
        </div>
      </div>

      {/* Lịch sử các đợt thanh toán */}
      <Card>
        <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Receipt className="h-4 w-4 text-primary" />
            Lịch sử đặt cọc &amp; thanh toán ({payments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
          {payments.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
              {totalAmount > 0
                ? "Chưa có đợt thanh toán nào được ghi nhận. Bấm Ghi nhận thanh toán để thu đặt cọc hoặc tất toán."
                : "Chưa có hạng mục báo giá được khách đồng ý nên chưa phát sinh công nợ cần thu."}
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-2.5 md:hidden">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-primary">
                          {p.code}
                        </span>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatDateTime(p.payment_date)}
                        </p>
                      </div>
                      <span className="text-sm font-bold tabular-nums text-emerald-700">
                        +{formatCurrency(p.amount)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        {PAYMENT_KIND_META[p.payment_kind]}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {PAYMENT_METHOD_META[p.payment_method]}
                      </Badge>
                    </div>

                    {p.notes ? (
                      <p className="mt-1.5 text-[11px] text-slate-600">
                        {p.notes}
                      </p>
                    ) : null}

                    {canManageFinance ? (
                      <div className="mt-2 flex justify-end border-t pt-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleDeletePayment(p.id, p.code)}
                          className="h-7 text-[11px] text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Hủy phiếu thu
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã phiếu thu</TableHead>
                      <TableHead>Thời gian thu</TableHead>
                      <TableHead>Phân loại</TableHead>
                      <TableHead>Hình thức</TableHead>
                      <TableHead>Ghi chú</TableHead>
                      <TableHead className="text-right">Số tiền</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="whitespace-nowrap font-mono text-xs font-bold text-primary">
                          {p.code}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-slate-600">
                          {formatDateTime(p.payment_date)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant="outline" className="text-xs">
                            {PAYMENT_KIND_META[p.payment_kind]}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                            {PAYMENT_METHOD_META[p.payment_method]}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-xs text-xs text-slate-600">
                          {p.notes ?? "—"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right font-bold tabular-nums text-emerald-700">
                          {formatCurrency(p.amount)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          {canManageFinance ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              disabled={isPending}
                              onClick={() => handleDeletePayment(p.id, p.code)}
                              className="h-8 w-8 text-red-600 hover:bg-red-50"
                              title="Hủy phiếu thanh toán"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              Chỉ xem
                            </span>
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

      {/* Dialog Ghi nhận thanh toán / đặt cọc */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Ghi nhận Thanh toán / Đặt cọc</DialogTitle>
            <DialogDescription>
              Hồ sơ <strong className="text-slate-800">{detail.code}</strong> •
              Còn phải thu:{" "}
              <strong className="text-red-600">
                {formatCurrency(remainingAmount)}
              </strong>
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmitPayment)}
            className="space-y-4"
          >
            {serverError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {serverError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="pay_amount">
                  Số tiền thu (đ) <span className="text-red-500">*</span>
                </Label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      form.setValue(
                        "amount",
                        String(Math.max(1000, Math.round(remainingAmount / 2)))
                      );
                      form.setValue("payment_kind", "deposit");
                    }}
                    className="rounded border px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Cọc 50%
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      form.setValue("amount", String(remainingAmount));
                      form.setValue("payment_kind", "final");
                    }}
                    className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                  >
                    Trả đủ còn lại
                  </button>
                </div>
              </div>
              <Input
                id="pay_amount"
                type="number"
                min={1}
                max={remainingAmount}
                step={1000}
                {...form.register("amount")}
              />
              {form.formState.errors.amount ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.amount.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Phân loại đợt thu</Label>
                <Controller
                  control={form.control}
                  name="payment_kind"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="deposit">Đặt cọc</SelectItem>
                        <SelectItem value="partial">Thanh toán đợt</SelectItem>
                        <SelectItem value="final">Tất toán cuối</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Hình thức thanh toán</Label>
                <Controller
                  control={form.control}
                  name="payment_method"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Tiền mặt</SelectItem>
                        <SelectItem value="bank_transfer">
                          Chuyển khoản
                        </SelectItem>
                        <SelectItem value="card">Thẻ / POS</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay_date">Thời gian giao dịch</Label>
              <Input
                id="pay_date"
                type="datetime-local"
                {...form.register("payment_date")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay_notes">Ghi chú</Label>
              <Textarea
                id="pay_notes"
                rows={2}
                placeholder="VD: Khách chuyển khoản Vietcombank, tất toán sau khi nhận xe."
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
                {isPending ? "Đang lưu..." : "Xác nhận thu tiền"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
