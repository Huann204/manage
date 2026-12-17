"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createCashflowAction,
  deleteCashflowAction,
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
import {
  formatCurrency,
  formatDateTime,
  normalizeLicensePlate,
} from "@/lib/utils/format";
import {
  cashflowFormSchema,
  paymentFormSchema,
  type CashflowFormValues,
  type PaymentFormValues,
} from "@/lib/validations/workshop";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  REPAIR_ORDER_STATUS_META,
  type CashflowTransactionWithRelations,
  type CustomerDebtSummary,
  type FinanceSummary,
  type RepairOrderDebtItem,
} from "@/types/domain";

interface FinanceClientProps {
  summary: FinanceSummary;
  transactions: CashflowTransactionWithRelations[];
  orderDebts: RepairOrderDebtItem[];
  customerDebts: CustomerDebtSummary[];
}

type FinanceTab = "cashflow" | "order_debts" | "customer_debts";

function toLocalDateTimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function FinanceClient({
  summary,
  transactions,
  orderDebts,
  customerDebts,
}: FinanceClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<FinanceTab>("cashflow");

  // Filter Sổ quỹ
  const [txSearch, setTxSearch] = useState("");
  const [txTypeFilter, setTxTypeFilter] = useState<"ALL" | "income" | "expense">(
    "ALL"
  );

  // Filter Công nợ hồ sơ
  const [debtSearch, setDebtSearch] = useState("");
  const [debtFilter, setDebtFilter] = useState("ALL");

  // Filter Công nợ khách hàng
  const [custSearch, setCustSearch] = useState("");

  // Modal tạo giao dịch Thu / Chi thủ công
  const [cashflowModalOpen, setCashflowModalOpen] = useState(false);
  const [cashflowError, setCashflowError] = useState<string | null>(null);

  const cashflowForm = useForm<CashflowFormValues>({
    resolver: zodResolver(cashflowFormSchema),
    mode: "onBlur",
    defaultValues: {
      tx_type: "expense",
      category: EXPENSE_CATEGORIES[0],
      amount: "",
      payment_method: "cash",
      transaction_date: toLocalDateTimeInput(new Date()),
      description: "",
      notes: "",
    },
  });

  const watchedTxType = cashflowForm.watch("tx_type");
  const categoryOptions =
    watchedTxType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  // Modal thu thêm công nợ ngay tại trang Công nợ
  const [payTargetOrder, setPayTargetOrder] =
    useState<RepairOrderDebtItem | null>(null);
  const [payError, setPayError] = useState<string | null>(null);

  const paymentForm = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    mode: "onBlur",
    defaultValues: {
      amount: "",
      payment_method: "bank_transfer",
      payment_kind: "final",
      payment_date: toLocalDateTimeInput(new Date()),
      notes: "",
    },
  });

  const filteredTx = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (txTypeFilter !== "ALL" && tx.tx_type !== txTypeFilter) return false;
      if (!q) return true;
      return (
        tx.code.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (tx.repair_order?.code.toLowerCase().includes(q) ?? false) ||
        (tx.repair_order?.license_plate.toLowerCase().includes(q) ?? false) ||
        (tx.repair_order?.customer_name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [transactions, txSearch, txTypeFilter]);

  const filteredOrderDebts = useMemo(() => {
    const q = debtSearch.trim().toLowerCase();
    const qPlate = q ? normalizeLicensePlate(q) : "";
    return orderDebts.filter((item) => {
      if (debtFilter === "OPEN" && item.remaining_amount <= 0) return false;
      if (
        debtFilter !== "ALL" &&
        debtFilter !== "OPEN" &&
        item.payment_status !== debtFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.repair_order_code.toLowerCase().includes(q) ||
        item.customer.full_name.toLowerCase().includes(q) ||
        item.customer.phone.includes(q) ||
        item.vehicle.license_plate.toLowerCase().includes(q) ||
        (qPlate.length >= 2 &&
          normalizeLicensePlate(item.vehicle.license_plate).includes(qPlate)) ||
        `${item.vehicle.brand} ${item.vehicle.model}`.toLowerCase().includes(q)
      );
    });
  }, [orderDebts, debtSearch, debtFilter]);

  const filteredCustomerDebts = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    return customerDebts.filter((c) => {
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.customer_code.toLowerCase().includes(q) ||
        c.phone.includes(q)
      );
    });
  }, [customerDebts, custSearch]);

  const openCreateCashflow = (initialType: "income" | "expense") => {
    setCashflowError(null);
    cashflowForm.reset({
      tx_type: initialType,
      category:
        initialType === "income"
          ? INCOME_CATEGORIES[2]
          : EXPENSE_CATEGORIES[0],
      amount: "",
      payment_method: "cash",
      transaction_date: toLocalDateTimeInput(new Date()),
      description: "",
      notes: "",
    });
    setCashflowModalOpen(true);
  };

  const onSubmitCashflow = (values: CashflowFormValues) => {
    setCashflowError(null);
    startTransition(async () => {
      const res = await createCashflowAction({
        tx_type: values.tx_type,
        category: values.category,
        amount: Number(values.amount),
        payment_method: values.payment_method,
        transaction_date: values.transaction_date,
        description: values.description,
        notes: values.notes,
      });

      if (!res.ok) {
        setCashflowError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              cashflowForm.setError(key as keyof CashflowFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        toast.error(res.error);
        return;
      }

      setCashflowModalOpen(false);
      toast.success(res.message ?? "Đã ghi nhận giao dịch sổ quỹ.");
      router.refresh();
    });
  };

  const handleDeleteManualCashflow = (id: string) => {
    startTransition(async () => {
      const res = await deleteCashflowAction(id);
      if (res.ok) {
        toast.success(res.message ?? "Đã xóa giao dịch.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const openQuickPayModal = (item: RepairOrderDebtItem) => {
    setPayError(null);
    setPayTargetOrder(item);
    paymentForm.reset({
      amount: String(item.remaining_amount),
      payment_method: "bank_transfer",
      payment_kind: "final",
      payment_date: toLocalDateTimeInput(new Date()),
      notes: "",
    });
  };

  const onSubmitQuickPay = (values: PaymentFormValues) => {
    if (!payTargetOrder) return;
    setPayError(null);
    startTransition(async () => {
      const res = await recordPaymentAction({
        repair_order_id: payTargetOrder.repair_order_id,
        amount: Number(values.amount),
        payment_method: values.payment_method,
        payment_kind: values.payment_kind,
        payment_date: values.payment_date,
        notes: values.notes,
      });

      if (!res.ok) {
        setPayError(res.error);
        toast.error(res.error);
        return;
      }

      setPayTargetOrder(null);
      toast.success(res.message ?? "Đã ghi nhận thu tiền công nợ.");
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 sm:text-xl">
            <Wallet className="h-5 w-5 text-primary" />
            Quỹ Thu – Chi &amp; Theo dõi Công nợ
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Tổng hợp thu từ sửa chữa, các khoản chi vận hành xưởng và công nợ còn phải thu theo từng hồ sơ và khách hàng.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => openCreateCashflow("income")}
            className="h-10 flex-1 border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 sm:h-9 sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            Lập phiếu Thu
          </Button>
          <Button
            type="button"
            onClick={() => openCreateCashflow("expense")}
            className="h-10 flex-1 sm:h-9 sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            Lập phiếu Chi
          </Button>
        </div>
      </div>

      {/* 4 thẻ KPI Tài chính */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-3.5 sm:p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Tổng Thu quỹ
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-emerald-700 sm:text-xl">
                {formatCurrency(summary.totalIncome)}
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-3.5 sm:p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Tổng Chi quỹ
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-red-600 sm:text-xl">
                {formatCurrency(summary.totalExpense)}
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-3.5 sm:p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Số dư Quỹ hiện tại
              </p>
              <p
                className={cn(
                  "mt-1 text-lg font-bold tabular-nums sm:text-xl",
                  summary.cashBalance >= 0 ? "text-primary" : "text-red-600"
                )}
              >
                {formatCurrency(summary.cashBalance)}
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Wallet className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-3.5 sm:p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Công nợ phải thu ({summary.unpaidOrdersCount} hồ sơ)
              </p>
              <p
                className={cn(
                  "mt-1 text-lg font-bold tabular-nums sm:text-xl",
                  summary.totalDebt > 0 ? "text-amber-700" : "text-emerald-700"
                )}
              >
                {formatCurrency(summary.totalDebt)}
              </p>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <CreditCard className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs chuyển giữa Sổ quỹ Thu-Chi, Công nợ hồ sơ và Công nợ khách hàng */}
      <div className="inline-flex w-full rounded-lg border border-slate-200 bg-slate-100/80 p-1 sm:w-auto">
        <button
          type="button"
          onClick={() => setActiveTab("cashflow")}
          className={cn(
            "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:text-sm",
            activeTab === "cashflow"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Sổ quỹ Thu – Chi ({transactions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("order_debts")}
          className={cn(
            "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:text-sm",
            activeTab === "order_debts"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Công nợ Hồ sơ ({orderDebts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("customer_debts")}
          className={cn(
            "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:text-sm",
            activeTab === "customer_debts"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Theo Khách hàng ({customerDebts.length})
        </button>
      </div>

      {/* TAB 1: SỔ QUỸ THU - CHI */}
      {activeTab === "cashflow" ? (
        <div className="space-y-4">
          <Card>
            <CardContent className="grid gap-3 p-3.5 sm:grid-cols-12 sm:p-4">
              <div className="relative sm:col-span-8">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Tìm mã phiếu PT/PC, nội dung, nhóm giao dịch, mã hồ sơ hoặc biển số..."
                  className="pl-9"
                />
              </div>
              <div className="sm:col-span-4">
                <Select
                  value={txTypeFilter}
                  onValueChange={(v) =>
                    setTxTypeFilter(v as "ALL" | "income" | "expense")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Tất cả Thu &amp; Chi</SelectItem>
                    <SelectItem value="income">Chỉ khoản Thu (+)</SelectItem>
                    <SelectItem value="expense">Chỉ khoản Chi (-)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
              <CardTitle className="text-sm sm:text-base">
                Lịch sử giao dịch Quỹ ({filteredTx.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
              {filteredTx.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Không có giao dịch nào phù hợp bộ lọc.
                </div>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="space-y-2.5 md:hidden">
                    {filteredTx.map((tx) => {
                      const isIncome = tx.tx_type === "income";
                      return (
                        <div
                          key={tx.id}
                          className="rounded-lg border bg-slate-50/70 p-3 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-slate-900">
                                  {tx.code}
                                </span>
                                <Badge
                                  variant={isIncome ? "success" : "destructive"}
                                  className="text-[10px]"
                                >
                                  {isIncome ? "Thu" : "Chi"}
                                </Badge>
                              </div>
                              <p className="mt-0.5 text-[11px] text-muted-foreground">
                                {formatDateTime(tx.transaction_date)}
                              </p>
                            </div>
                            <span
                              className={cn(
                                "text-sm font-bold tabular-nums",
                                isIncome ? "text-emerald-700" : "text-red-600"
                              )}
                            >
                              {isIncome ? "+" : "-"}
                              {formatCurrency(tx.amount)}
                            </span>
                          </div>

                          <p className="mt-2 font-medium text-slate-900">
                            {tx.description}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span>{tx.category}</span>
                            <span>•</span>
                            <span>{PAYMENT_METHOD_META[tx.payment_method]}</span>
                            {tx.repair_order ? (
                              <>
                                <span>•</span>
                                <Link
                                  href={`/receptions/${tx.repair_order.id}#payments`}
                                  className="font-semibold text-primary hover:underline"
                                >
                                  {tx.repair_order.code}
                                </Link>
                              </>
                            ) : null}
                          </div>

                          {!tx.payment_id ? (
                            <div className="mt-2 flex justify-end border-t pt-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isPending}
                                onClick={() =>
                                  handleDeleteManualCashflow(tx.id)
                                }
                                className="h-7 text-[11px] text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3 w-3" />
                                Xóa giao dịch
                              </Button>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Mã phiếu</TableHead>
                          <TableHead>Ngày giao dịch</TableHead>
                          <TableHead>Loại &amp; Nhóm</TableHead>
                          <TableHead>Nội dung giao dịch</TableHead>
                          <TableHead>Hình thức</TableHead>
                          <TableHead className="text-right">Số tiền</TableHead>
                          <TableHead className="text-right">Thao tác</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredTx.map((tx) => {
                          const isIncome = tx.tx_type === "income";
                          return (
                            <TableRow key={tx.id}>
                              <TableCell className="whitespace-nowrap font-mono text-xs font-bold text-slate-900">
                                {tx.code}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-xs text-slate-600">
                                {formatDateTime(tx.transaction_date)}
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col items-start gap-1">
                                  <Badge
                                    variant={
                                      isIncome ? "success" : "destructive"
                                    }
                                    className="text-[11px]"
                                  >
                                    {isIncome ? "Khoản Thu" : "Khoản Chi"}
                                  </Badge>
                                  <span className="text-xs text-slate-600">
                                    {tx.category}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <p className="text-xs font-medium text-slate-900">
                                  {tx.description}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                  {tx.repair_order ? (
                                    <Link
                                      href={`/receptions/${tx.repair_order.id}#payments`}
                                      className="font-semibold text-primary hover:underline"
                                    >
                                      Hồ sơ {tx.repair_order.code} (
                                      {tx.repair_order.license_plate})
                                    </Link>
                                  ) : null}
                                  {tx.notes ? <span>{tx.notes}</span> : null}
                                </div>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-xs text-slate-600">
                                {PAYMENT_METHOD_META[tx.payment_method]}
                              </TableCell>
                              <TableCell
                                className={cn(
                                  "whitespace-nowrap text-right font-bold tabular-nums",
                                  isIncome
                                    ? "text-emerald-700"
                                    : "text-red-600"
                                )}
                              >
                                {isIncome ? "+" : "-"}
                                {formatCurrency(tx.amount)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right">
                                {tx.payment_id ? (
                                  <span
                                    className="text-[11px] text-muted-foreground"
                                    title="Giao dịch tự động từ thanh toán hồ sơ"
                                  >
                                    Từ hồ sơ
                                  </span>
                                ) : (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    disabled={isPending}
                                    onClick={() =>
                                      handleDeleteManualCashflow(tx.id)
                                    }
                                    className="h-8 w-8 text-red-600 hover:bg-red-50"
                                    title="Xóa giao dịch thu/chi thủ công"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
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
        </div>
      ) : null}

      {/* TAB 2: CÔNG NỢ THEO HỒ SƠ */}
      {activeTab === "order_debts" ? (
        <div className="space-y-4">
          <Card>
            <CardContent className="grid gap-3 p-3.5 sm:grid-cols-12 sm:p-4">
              <div className="relative sm:col-span-8">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={debtSearch}
                  onChange={(e) => setDebtSearch(e.target.value)}
                  placeholder="Tìm mã hồ sơ, biển số xe, tên khách hàng hoặc SĐT..."
                  className="pl-9"
                />
              </div>
              <div className="sm:col-span-4">
                <Select value={debtFilter} onValueChange={setDebtFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Tất cả hồ sơ</SelectItem>
                    <SelectItem value="OPEN">Đang còn công nợ</SelectItem>
                    <SelectItem value="unpaid">Chưa thanh toán</SelectItem>
                    <SelectItem value="partial">Thanh toán 1 phần</SelectItem>
                    <SelectItem value="paid">Đã thanh toán đủ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
              <CardTitle className="text-sm sm:text-base">
                Công nợ theo Hồ sơ sửa chữa ({filteredOrderDebts.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
              {filteredOrderDebts.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Chưa có hồ sơ nào phát sinh công nợ phù hợp bộ lọc.
                </div>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="space-y-3 md:hidden">
                    {filteredOrderDebts.map((item) => {
                      const payMeta = PAYMENT_STATUS_META[item.payment_status];
                      const roMeta = REPAIR_ORDER_STATUS_META[item.status];
                      return (
                        <div
                          key={item.repair_order_id}
                          className="rounded-lg border bg-slate-50/70 p-3.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link
                                href={`/receptions/${item.repair_order_id}#payments`}
                                className="font-mono font-bold text-primary hover:underline"
                              >
                                {item.repair_order_code}
                              </Link>
                              <div className="mt-1 flex items-center gap-1.5">
                                <span className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono font-bold text-slate-900">
                                  {item.vehicle.license_plate}
                                </span>
                                <span className="text-slate-700">
                                  {item.customer.full_name}
                                </span>
                              </div>
                            </div>
                            <Badge variant={payMeta.variant}>
                              {payMeta.label}
                            </Badge>
                          </div>

                          <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-md border bg-white p-2 text-center">
                            <div>
                              <p className="text-[10px] text-muted-foreground">
                                Phải thu
                              </p>
                              <p className="font-bold tabular-nums text-slate-900">
                                {formatCurrency(item.total_amount)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] text-muted-foreground">
                                Đã trả
                              </p>
                              <p className="font-bold tabular-nums text-emerald-700">
                                {formatCurrency(item.paid_amount)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] text-muted-foreground">
                                Còn nợ
                              </p>
                              <p
                                className={cn(
                                  "font-bold tabular-nums",
                                  item.remaining_amount > 0
                                    ? "text-red-600"
                                    : "text-emerald-700"
                                )}
                              >
                                {formatCurrency(item.remaining_amount)}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <Badge variant={roMeta.variant} className="text-[10px]">
                              {roMeta.label}
                            </Badge>
                            <div className="flex gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                asChild
                                className="h-8 bg-white"
                              >
                                <a
                                  href={`/api/export/payment/${item.repair_order_id}`}
                                >
                                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                                  Excel
                                </a>
                              </Button>
                              {item.remaining_amount > 0 ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => openQuickPayModal(item)}
                                  className="h-8"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Thu thêm
                                </Button>
                              ) : null}
                            </div>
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
                          <TableHead>Hồ sơ &amp; Tiến độ</TableHead>
                          <TableHead>Khách hàng &amp; Xe</TableHead>
                          <TableHead className="text-right">
                            Phải thanh toán
                          </TableHead>
                          <TableHead className="text-right">
                            Đã thanh toán
                          </TableHead>
                          <TableHead className="text-right">
                            Còn phải thu
                          </TableHead>
                          <TableHead className="text-center">
                            Thanh toán
                          </TableHead>
                          <TableHead className="text-right">Thao tác</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredOrderDebts.map((item) => {
                          const payMeta =
                            PAYMENT_STATUS_META[item.payment_status];
                          const roMeta = REPAIR_ORDER_STATUS_META[item.status];
                          return (
                            <TableRow key={item.repair_order_id}>
                              <TableCell className="whitespace-nowrap">
                                <Link
                                  href={`/receptions/${item.repair_order_id}#payments`}
                                  className="font-mono text-xs font-bold text-primary hover:underline"
                                >
                                  {item.repair_order_code}
                                </Link>
                                <div className="mt-1">
                                  <Badge
                                    variant={roMeta.variant}
                                    className="text-[10px]"
                                  >
                                    {roMeta.label}
                                  </Badge>
                                </div>
                              </TableCell>
                              <TableCell>
                                <p className="text-xs font-semibold text-slate-900">
                                  {item.customer.full_name} •{" "}
                                  {item.customer.phone}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  <span className="font-mono font-semibold text-slate-700">
                                    {item.vehicle.license_plate}
                                  </span>{" "}
                                  • {item.vehicle.brand} {item.vehicle.model}
                                </p>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right text-xs font-semibold tabular-nums text-slate-900">
                                {formatCurrency(item.total_amount)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right text-xs font-semibold tabular-nums text-emerald-700">
                                {formatCurrency(item.paid_amount)}
                              </TableCell>
                              <TableCell
                                className={cn(
                                  "whitespace-nowrap text-right text-xs font-bold tabular-nums",
                                  item.remaining_amount > 0
                                    ? "text-red-600"
                                    : "text-emerald-700"
                                )}
                              >
                                {formatCurrency(item.remaining_amount)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-center">
                                <Badge variant={payMeta.variant}>
                                  {payMeta.label}
                                </Badge>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="h-8 text-xs"
                                    title="Xuất phiếu thanh toán Excel"
                                  >
                                    <a
                                      href={`/api/export/payment/${item.repair_order_id}`}
                                    >
                                      <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                                      Excel
                                    </a>
                                  </Button>
                                  {item.remaining_amount > 0 ? (
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => openQuickPayModal(item)}
                                      className="h-8 text-xs"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                      Thu thêm
                                    </Button>
                                  ) : null}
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
        </div>
      ) : null}

      {/* TAB 3: CÔNG NỢ THEO KHÁCH HÀNG */}
      {activeTab === "customer_debts" ? (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-3.5 sm:p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={custSearch}
                  onChange={(e) => setCustSearch(e.target.value)}
                  placeholder="Tìm theo tên khách hàng, mã khách hoặc số điện thoại..."
                  className="pl-9"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Users className="h-4 w-4 text-primary" />
                Tổng hợp Công nợ theo Khách hàng ({filteredCustomerDebts.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
              {filteredCustomerDebts.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Chưa có dữ liệu công nợ theo khách hàng.
                </div>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="space-y-2.5 md:hidden">
                    {filteredCustomerDebts.map((c) => (
                      <Link
                        key={c.customer_id}
                        href={`/customers/${c.customer_id}`}
                        className="block rounded-lg border bg-slate-50/70 p-3 text-xs active:bg-slate-100"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-primary">
                            {c.full_name} ({c.customer_code})
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {c.order_count} hồ sơ
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          SĐT: {c.phone}
                        </p>
                        <div className="mt-2 grid grid-cols-3 gap-2 rounded border bg-white p-2 text-center">
                          <div>
                            <p className="text-[10px] text-muted-foreground">
                              Tổng tiền
                            </p>
                            <p className="font-bold tabular-nums text-slate-900">
                              {formatCurrency(c.total_amount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-muted-foreground">
                              Đã trả
                            </p>
                            <p className="font-bold tabular-nums text-emerald-700">
                              {formatCurrency(c.paid_amount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-muted-foreground">
                              Còn nợ
                            </p>
                            <p
                              className={cn(
                                "font-bold tabular-nums",
                                c.remaining_amount > 0
                                  ? "text-red-600"
                                  : "text-emerald-700"
                              )}
                            >
                              {formatCurrency(c.remaining_amount)}
                            </p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Khách hàng</TableHead>
                          <TableHead>Số điện thoại</TableHead>
                          <TableHead className="text-center">
                            Số hồ sơ phát sinh
                          </TableHead>
                          <TableHead className="text-right">
                            Tổng phải thu
                          </TableHead>
                          <TableHead className="text-right">
                            Đã thanh toán
                          </TableHead>
                          <TableHead className="text-right">
                            Công nợ còn lại
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredCustomerDebts.map((c) => (
                          <TableRow key={c.customer_id}>
                            <TableCell>
                              <Link
                                href={`/customers/${c.customer_id}`}
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                {c.full_name}
                              </Link>
                              <p className="text-[11px] text-muted-foreground">
                                {c.customer_code}
                              </p>
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-slate-700">
                              {c.phone}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-center text-xs font-semibold tabular-nums">
                              {c.order_count}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-right text-xs font-semibold tabular-nums">
                              {formatCurrency(c.total_amount)}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-right text-xs font-semibold tabular-nums text-emerald-700">
                              {formatCurrency(c.paid_amount)}
                            </TableCell>
                            <TableCell
                              className={cn(
                                "whitespace-nowrap text-right text-xs font-bold tabular-nums",
                                c.remaining_amount > 0
                                  ? "text-red-600"
                                  : "text-emerald-700"
                              )}
                            >
                              {formatCurrency(c.remaining_amount)}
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
        </div>
      ) : null}

      {/* Dialog Lập phiếu Thu / Chi quỹ xưởng */}
      <Dialog open={cashflowModalOpen} onOpenChange={setCashflowModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {watchedTxType === "income"
                ? "Lập phiếu Thu quỹ xưởng"
                : "Lập phiếu Chi quỹ xưởng"}
            </DialogTitle>
            <DialogDescription>
              Ghi nhận các khoản thu khác hoặc chi phí mua phụ tùng, vận hành xưởng vào Sổ quỹ Thu – Chi.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={cashflowForm.handleSubmit(onSubmitCashflow)}
            className="space-y-4"
          >
            {cashflowError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {cashflowError}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Loại phiếu</Label>
                <Controller
                  control={cashflowForm.control}
                  name="tx_type"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        const nextType = val as "income" | "expense";
                        field.onChange(nextType);
                        cashflowForm.setValue(
                          "category",
                          nextType === "income"
                            ? INCOME_CATEGORIES[2]
                            : EXPENSE_CATEGORIES[0]
                        );
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="income">Phiếu Thu (+)</SelectItem>
                        <SelectItem value="expense">Phiếu Chi (-)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Nhóm giao dịch</Label>
                <Controller
                  control={cashflowForm.control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryOptions.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cf_amount">
                  Số tiền (đ) <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cf_amount"
                  type="number"
                  min={1}
                  step={1000}
                  placeholder="VD: 500000"
                  {...cashflowForm.register("amount")}
                />
                {cashflowForm.formState.errors.amount ? (
                  <p className="text-xs text-red-600">
                    {cashflowForm.formState.errors.amount.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Hình thức</Label>
                <Controller
                  control={cashflowForm.control}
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
              <Label htmlFor="cf_date">Thời gian giao dịch</Label>
              <Input
                id="cf_date"
                type="datetime-local"
                {...cashflowForm.register("transaction_date")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cf_desc">
                Nội dung giao dịch <span className="text-red-500">*</span>
              </Label>
              <Input
                id="cf_desc"
                placeholder="VD: Chi mua phụ tùng lọc gió cho xe 51H-888.99"
                {...cashflowForm.register("description")}
              />
              {cashflowForm.formState.errors.description ? (
                <p className="text-xs text-red-600">
                  {cashflowForm.formState.errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cf_notes">Ghi chú thêm</Label>
              <Textarea
                id="cf_notes"
                rows={2}
                placeholder="Số chứng từ hoặc người nhận..."
                {...cashflowForm.register("notes")}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCashflowModalOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Đang lưu..." : "Lưu giao dịch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Thu thêm công nợ trực tiếp tại trang Công nợ */}
      <Dialog
        open={Boolean(payTargetOrder)}
        onOpenChange={(open) => {
          if (!open) setPayTargetOrder(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Thu tiền công nợ hồ sơ</DialogTitle>
            <DialogDescription>
              Hồ sơ{" "}
              <strong className="text-slate-800">
                {payTargetOrder?.repair_order_code}
              </strong>{" "}
              ({payTargetOrder?.vehicle.license_plate} –{" "}
              {payTargetOrder?.customer.full_name}) • Còn nợ:{" "}
              <strong className="text-red-600">
                {payTargetOrder
                  ? formatCurrency(payTargetOrder.remaining_amount)
                  : "0 đ"}
              </strong>
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={paymentForm.handleSubmit(onSubmitQuickPay)}
            className="space-y-4"
          >
            {payError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {payError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="quick_pay_amount">
                  Số tiền thu (đ) <span className="text-red-500">*</span>
                </Label>
                {payTargetOrder ? (
                  <button
                    type="button"
                    onClick={() => {
                      paymentForm.setValue(
                        "amount",
                        String(payTargetOrder.remaining_amount)
                      );
                      paymentForm.setValue("payment_kind", "final");
                    }}
                    className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                  >
                    Trả đủ còn lại
                  </button>
                ) : null}
              </div>
              <Input
                id="quick_pay_amount"
                type="number"
                min={1}
                max={payTargetOrder?.remaining_amount}
                step={1000}
                {...paymentForm.register("amount")}
              />
              {paymentForm.formState.errors.amount ? (
                <p className="text-xs text-red-600">
                  {paymentForm.formState.errors.amount.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Phân loại</Label>
                <Controller
                  control={paymentForm.control}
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
                <Label>Hình thức</Label>
                <Controller
                  control={paymentForm.control}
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
              <Label htmlFor="quick_pay_notes">Ghi chú</Label>
              <Textarea
                id="quick_pay_notes"
                rows={2}
                placeholder="Ghi chú thu thêm công nợ..."
                {...paymentForm.register("notes")}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPayTargetOrder(null)}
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
    </div>
  );
}
