import { randomUUID } from "node:crypto";
import { readLocalStore, writeLocalStore } from "@/lib/db/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeLicensePlate } from "@/lib/utils/format";
import type { CashflowInput, PaymentInput } from "@/lib/validations/workshop";
import {
  PAYMENT_KIND_META,
  type CashflowTransaction,
  type CashflowTransactionWithRelations,
  type CashflowType,
  type Customer,
  type CustomerDebtSummary,
  type FinanceSummary,
  type Payment,
  type PaymentStatus,
  type Quotation,
  type QuotationItem,
  type QuotationItemType,
  type RepairOrder,
  type RepairOrderDebtItem,
  type Vehicle,
} from "@/types/domain";

export interface CashflowFilterParams {
  search?: string;
  txType?: "ALL" | CashflowType;
  category?: string;
}

export interface PaymentReceiptExportBundle {
  repairOrder: RepairOrder;
  customer: Customer;
  vehicle: Vehicle;
  approvedItems: Array<{
    item_code: string;
    item_name: string;
    item_type: QuotationItemType;
    unit: string;
    quantity: number;
    unit_price: number;
    line_total: number;
    quotation_code: string;
    is_supplementary: boolean;
  }>;
  payments: Payment[];
}

export function resolvePaymentStatus(
  totalAmount: number,
  paidAmount: number
): PaymentStatus {
  if (paidAmount <= 0) return "unpaid";
  if (totalAmount > 0 && paidAmount >= totalAmount) return "paid";
  return "partial";
}

function generateNextCode(
  prefixBase: string,
  existingCodes: string[]
): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prefix = `${prefixBase}-${ym}-`;
  let maxSeq = 0;
  for (const code of existingCodes) {
    if (code.startsWith(prefix)) {
      const n = Number(code.slice(prefix.length));
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

function normalizePayment(raw: Payment): Payment {
  return {
    ...raw,
    amount: Number(raw.amount),
  };
}

function normalizeCashflow(raw: CashflowTransaction): CashflowTransaction {
  return {
    ...raw,
    amount: Number(raw.amount),
  };
}

export async function listPaymentsByRepairOrder(
  repairOrderId: string
): Promise<Payment[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return store.payments
      .filter((p) => p.repair_order_id === repairOrderId)
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date))
      .map(normalizePayment);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .eq("repair_order_id", repairOrderId)
    .order("payment_date", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as Payment[]).map(normalizePayment);
}

export async function recalculateRepairOrderPaymentTotals(
  repairOrderId: string
): Promise<{ paid_amount: number; payment_status: PaymentStatus }> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const roIdx = store.repairOrders.findIndex((r) => r.id === repairOrderId);
    if (roIdx === -1) throw new Error("Không tìm thấy hồ sơ lượt xe.");

    const paidAmount = store.payments
      .filter((p) => p.repair_order_id === repairOrderId)
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const totalAmount = Number(store.repairOrders[roIdx].total_amount);
    const paymentStatus = resolvePaymentStatus(totalAmount, paidAmount);

    store.repairOrders[roIdx] = {
      ...store.repairOrders[roIdx],
      paid_amount: paidAmount,
      payment_status: paymentStatus,
      updated_at: new Date().toISOString(),
    };
    await writeLocalStore(store);
    return { paid_amount: paidAmount, payment_status: paymentStatus };
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: ro, error: rErr }, { data: payments, error: pErr }] =
    await Promise.all([
      supabase
        .from("repair_orders")
        .select("id, total_amount")
        .eq("id", repairOrderId)
        .single(),
      supabase
        .from("payments")
        .select("amount")
        .eq("repair_order_id", repairOrderId),
    ]);

  if (rErr || !ro) throw new Error(rErr?.message ?? "Không tìm thấy hồ sơ xe.");
  if (pErr) throw new Error(pErr.message);

  const paidAmount = (payments ?? []).reduce(
    (sum, p) => sum + Number(p.amount),
    0
  );
  const totalAmount = Number(ro.total_amount);
  const paymentStatus = resolvePaymentStatus(totalAmount, paidAmount);

  const { error: upErr } = await supabase
    .from("repair_orders")
    .update({
      paid_amount: paidAmount,
      payment_status: paymentStatus,
    })
    .eq("id", repairOrderId);

  if (upErr) throw new Error(upErr.message);
  return { paid_amount: paidAmount, payment_status: paymentStatus };
}

export async function recordRepairOrderPayment(
  input: PaymentInput
): Promise<Payment> {
  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const roIdx = store.repairOrders.findIndex(
      (r) => r.id === input.repair_order_id
    );
    if (roIdx === -1) throw new Error("Không tìm thấy hồ sơ sửa chữa.");

    const ro = store.repairOrders[roIdx];
    if (ro.status === "cancelled") {
      throw new Error("Không thể thu tiền cho hồ sơ đã hủy.");
    }

    const totalAmount = Number(ro.total_amount);
    if (totalAmount <= 0) {
      throw new Error(
        "Hồ sơ chưa có hạng mục báo giá nào được khách hàng đồng ý (tổng tiền bằng 0)."
      );
    }

    const currentPaid = store.payments
      .filter((p) => p.repair_order_id === ro.id)
      .reduce((sum, p) => sum + Number(p.amount), 0);
    const remaining = Math.max(0, totalAmount - currentPaid);

    if (remaining <= 0) {
      throw new Error("Hồ sơ này đã thanh toán đủ công nợ.");
    }
    if (input.amount > remaining) {
      throw new Error(
        `Số tiền thu (${new Intl.NumberFormat("vi-VN").format(input.amount)} đ) vượt quá số tiền còn phải thu (${new Intl.NumberFormat("vi-VN").format(remaining)} đ).`
      );
    }

    const customer = store.customers.find((c) => c.id === ro.customer_id);
    const vehicle = store.vehicles.find((v) => v.id === ro.vehicle_id);

    const paymentCode = generateNextCode(
      "TT",
      store.payments.map((p) => p.code)
    );
    const cashflowCode = generateNextCode(
      "PT",
      store.cashflowTransactions.map((t) => t.code)
    );

    const payment: Payment = {
      id: randomUUID(),
      code: paymentCode,
      repair_order_id: ro.id,
      customer_id: ro.customer_id,
      payment_date: input.payment_date || now,
      amount: input.amount,
      payment_method: input.payment_method,
      payment_kind: input.payment_kind,
      notes: input.notes ?? null,
      created_at: now,
      updated_at: now,
    };

    const cashflow: CashflowTransaction = {
      id: randomUUID(),
      code: cashflowCode,
      tx_type: "income",
      category: "Thu thanh toán sửa chữa",
      transaction_date: payment.payment_date,
      amount: input.amount,
      payment_method: input.payment_method,
      description: `${PAYMENT_KIND_META[input.payment_kind]} hồ sơ ${ro.code}${vehicle ? ` (${vehicle.license_plate})` : ""}${customer ? ` - ${customer.full_name}` : ""}`,
      repair_order_id: ro.id,
      payment_id: payment.id,
      notes:
        input.notes ?? `Tự động ghi nhận từ phiếu thanh toán ${paymentCode}`,
      created_at: now,
      updated_at: now,
    };

    store.payments.unshift(payment);
    store.cashflowTransactions.unshift(cashflow);
    await writeLocalStore(store);
    await recalculateRepairOrderPaymentTotals(ro.id);
    return payment;
  }

  const supabase = await createSupabaseServerClient();
  const [
    { data: ro, error: rErr },
    { data: existingPayments, error: pErr },
    { data: existingCashflows, error: cfErr },
  ] = await Promise.all([
    supabase
      .from("repair_orders")
      .select("*")
      .eq("id", input.repair_order_id)
      .single(),
    supabase.from("payments").select("id, code, repair_order_id, amount"),
    supabase.from("cashflow_transactions").select("code"),
  ]);

  if (rErr || !ro) throw new Error(rErr?.message ?? "Không tìm thấy hồ sơ xe.");
  if (pErr) throw new Error(pErr.message);
  if (cfErr) throw new Error(cfErr.message);

  if (ro.status === "cancelled") {
    throw new Error("Không thể thu tiền cho hồ sơ đã hủy.");
  }

  const totalAmount = Number(ro.total_amount);
  if (totalAmount <= 0) {
    throw new Error(
      "Hồ sơ chưa có hạng mục báo giá nào được khách hàng đồng ý (tổng tiền bằng 0)."
    );
  }

  const allPayments = (existingPayments ?? []) as Pick<
    Payment,
    "id" | "code" | "repair_order_id" | "amount"
  >[];
  const currentPaid = allPayments
    .filter((p) => p.repair_order_id === ro.id)
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const remaining = Math.max(0, totalAmount - currentPaid);

  if (remaining <= 0) {
    throw new Error("Hồ sơ này đã thanh toán đủ công nợ.");
  }
  if (input.amount > remaining) {
    throw new Error(
      `Số tiền thu (${new Intl.NumberFormat("vi-VN").format(input.amount)} đ) vượt quá số tiền còn phải thu (${new Intl.NumberFormat("vi-VN").format(remaining)} đ).`
    );
  }

  const [{ data: customer }, { data: vehicle }] = await Promise.all([
    supabase
      .from("customers")
      .select("full_name")
      .eq("id", ro.customer_id)
      .maybeSingle(),
    supabase
      .from("vehicles")
      .select("license_plate")
      .eq("id", ro.vehicle_id)
      .maybeSingle(),
  ]);

  const paymentCode = generateNextCode(
    "TT",
    allPayments.map((p) => p.code)
  );
  const cashflowCode = generateNextCode(
    "PT",
    ((existingCashflows ?? []) as { code: string }[]).map((c) => c.code)
  );

  const { data: createdPayment, error: insPayErr } = await supabase
    .from("payments")
    .insert({
      code: paymentCode,
      repair_order_id: ro.id,
      customer_id: ro.customer_id,
      payment_date: input.payment_date || now,
      amount: input.amount,
      payment_method: input.payment_method,
      payment_kind: input.payment_kind,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (insPayErr || !createdPayment) {
    throw new Error(insPayErr?.message ?? "Không thể ghi nhận thanh toán.");
  }

  const { error: insCfErr } = await supabase
    .from("cashflow_transactions")
    .insert({
      code: cashflowCode,
      tx_type: "income",
      category: "Thu thanh toán sửa chữa",
      transaction_date: createdPayment.payment_date,
      amount: input.amount,
      payment_method: input.payment_method,
      description: `${PAYMENT_KIND_META[input.payment_kind]} hồ sơ ${ro.code}${vehicle ? ` (${vehicle.license_plate})` : ""}${customer ? ` - ${customer.full_name}` : ""}`,
      repair_order_id: ro.id,
      payment_id: createdPayment.id,
      notes:
        input.notes ?? `Tự động ghi nhận từ phiếu thanh toán ${paymentCode}`,
    });

  if (insCfErr) {
    await supabase.from("payments").delete().eq("id", createdPayment.id);
    throw new Error(insCfErr.message);
  }

  await recalculateRepairOrderPaymentTotals(ro.id as string);
  return normalizePayment(createdPayment as Payment);
}

export async function deleteRepairOrderPayment(
  paymentId: string
): Promise<string> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const target = store.payments.find((p) => p.id === paymentId);
    if (!target) throw new Error("Không tìm thấy khoản thanh toán cần xóa.");

    store.payments = store.payments.filter((p) => p.id !== paymentId);
    store.cashflowTransactions = store.cashflowTransactions.filter(
      (t) => t.payment_id !== paymentId
    );
    await writeLocalStore(store);
    await recalculateRepairOrderPaymentTotals(target.repair_order_id);
    return target.repair_order_id;
  }

  const supabase = await createSupabaseServerClient();
  const { data: target, error: findErr } = await supabase
    .from("payments")
    .select("id, repair_order_id")
    .eq("id", paymentId)
    .single();

  if (findErr || !target) {
    throw new Error(
      findErr?.message ?? "Không tìm thấy khoản thanh toán cần xóa."
    );
  }

  // cashflow_transactions có ON DELETE CASCADE tới payments(id)
  const { error: delErr } = await supabase
    .from("payments")
    .delete()
    .eq("id", paymentId);
  if (delErr) throw new Error(delErr.message);

  await recalculateRepairOrderPaymentTotals(target.repair_order_id as string);
  return target.repair_order_id as string;
}

export async function listCashflowTransactions(
  filters?: CashflowFilterParams
): Promise<CashflowTransactionWithRelations[]> {
  let transactions: CashflowTransaction[];
  let repairOrders: RepairOrder[];
  let customers: Customer[];
  let vehicles: Vehicle[];

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    transactions = store.cashflowTransactions;
    repairOrders = store.repairOrders;
    customers = store.customers;
    vehicles = store.vehicles;
  } else {
    const supabase = await createSupabaseServerClient();
    const [cfRes, roRes, cRes, vRes] = await Promise.all([
      supabase
        .from("cashflow_transactions")
        .select("*")
        .order("transaction_date", { ascending: false }),
      supabase
        .from("repair_orders")
        .select("id, code, customer_id, vehicle_id"),
      supabase.from("customers").select("id, full_name"),
      supabase.from("vehicles").select("id, license_plate"),
    ]);

    if (cfRes.error) throw new Error(cfRes.error.message);
    if (roRes.error) throw new Error(roRes.error.message);
    if (cRes.error) throw new Error(cRes.error.message);
    if (vRes.error) throw new Error(vRes.error.message);

    transactions = (cfRes.data ?? []) as CashflowTransaction[];
    repairOrders = (roRes.data ?? []) as RepairOrder[];
    customers = (cRes.data ?? []) as Customer[];
    vehicles = (vRes.data ?? []) as Vehicle[];
  }

  const roMap = new Map(repairOrders.map((r) => [r.id, r]));
  const cMap = new Map(customers.map((c) => [c.id, c]));
  const vMap = new Map(vehicles.map((v) => [v.id, v]));

  const joined: CashflowTransactionWithRelations[] = transactions.map((raw) => {
    const tx = normalizeCashflow(raw);
    const ro = tx.repair_order_id ? roMap.get(tx.repair_order_id) : undefined;
    const cust = ro ? cMap.get(ro.customer_id) : undefined;
    const veh = ro ? vMap.get(ro.vehicle_id) : undefined;

    return {
      ...tx,
      repair_order: ro
        ? {
            id: ro.id,
            code: ro.code,
            license_plate: veh?.license_plate ?? "N/A",
            customer_name: cust?.full_name ?? "Khách lẻ",
          }
        : null,
    };
  });

  const q = filters?.search?.trim().toLowerCase();
  const txTypeFilter = filters?.txType ?? "ALL";
  const catFilter = filters?.category ?? "ALL";

  return joined
    .filter((tx) => {
      if (txTypeFilter !== "ALL" && tx.tx_type !== txTypeFilter) return false;
      if (catFilter !== "ALL" && tx.category !== catFilter) return false;
      if (!q) return true;
      return (
        tx.code.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (tx.repair_order?.code.toLowerCase().includes(q) ?? false) ||
        (tx.repair_order?.license_plate.toLowerCase().includes(q) ?? false) ||
        (tx.repair_order?.customer_name.toLowerCase().includes(q) ?? false)
      );
    })
    .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));
}

export async function createManualCashflowTransaction(
  input: CashflowInput
): Promise<CashflowTransaction> {
  const now = new Date().toISOString();
  const prefix = input.tx_type === "income" ? "PT" : "PC";

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const code = generateNextCode(
      prefix,
      store.cashflowTransactions.map((t) => t.code)
    );
    const created: CashflowTransaction = {
      id: randomUUID(),
      code,
      tx_type: input.tx_type,
      category: input.category,
      transaction_date: input.transaction_date || now,
      amount: input.amount,
      payment_method: input.payment_method,
      description: input.description,
      repair_order_id: null,
      payment_id: null,
      notes: input.notes ?? null,
      created_at: now,
      updated_at: now,
    };
    store.cashflowTransactions.unshift(created);
    await writeLocalStore(store);
    return created;
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing, error: eErr } = await supabase
    .from("cashflow_transactions")
    .select("code");
  if (eErr) throw new Error(eErr.message);

  const code = generateNextCode(
    prefix,
    ((existing ?? []) as { code: string }[]).map((t) => t.code)
  );

  const { data: created, error: insErr } = await supabase
    .from("cashflow_transactions")
    .insert({
      code,
      tx_type: input.tx_type,
      category: input.category,
      transaction_date: input.transaction_date || now,
      amount: input.amount,
      payment_method: input.payment_method,
      description: input.description,
      repair_order_id: null,
      payment_id: null,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (insErr) throw new Error(insErr.message);
  return normalizeCashflow(created as CashflowTransaction);
}

export async function deleteManualCashflowTransaction(
  id: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const target = store.cashflowTransactions.find((t) => t.id === id);
    if (!target) throw new Error("Không tìm thấy giao dịch cần xóa.");
    if (target.payment_id) {
      throw new Error(
        "Giao dịch này tự động liên kết với phiếu thanh toán hồ sơ xe. Hãy xóa trong phần Thanh toán của hồ sơ để công nợ luôn khớp."
      );
    }
    store.cashflowTransactions = store.cashflowTransactions.filter(
      (t) => t.id !== id
    );
    await writeLocalStore(store);
    return;
  }

  const supabase = await createSupabaseServerClient();
  const { data: target, error: findErr } = await supabase
    .from("cashflow_transactions")
    .select("id, payment_id")
    .eq("id", id)
    .single();

  if (findErr || !target) {
    throw new Error(findErr?.message ?? "Không tìm thấy giao dịch cần xóa.");
  }
  if (target.payment_id) {
    throw new Error(
      "Giao dịch này tự động liên kết với phiếu thanh toán hồ sơ xe. Hãy xóa trong phần Thanh toán của hồ sơ để công nợ luôn khớp."
    );
  }

  const { error: delErr } = await supabase
    .from("cashflow_transactions")
    .delete()
    .eq("id", id);
  if (delErr) throw new Error(delErr.message);
}

export async function getFinanceOverview(): Promise<{
  summary: FinanceSummary;
  transactions: CashflowTransactionWithRelations[];
  orderDebts: RepairOrderDebtItem[];
  customerDebts: CustomerDebtSummary[];
}> {
  let repairOrders: RepairOrder[];
  let customers: Customer[];
  let vehicles: Vehicle[];
  let payments: Payment[];
  let rawTransactions: CashflowTransaction[];

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    repairOrders = store.repairOrders;
    customers = store.customers;
    vehicles = store.vehicles;
    payments = store.payments;
    rawTransactions = store.cashflowTransactions;
  } else {
    const supabase = await createSupabaseServerClient();
    const [roRes, cRes, vRes, pRes, cfRes] = await Promise.all([
      supabase
        .from("repair_orders")
        .select("*")
        .order("received_at", { ascending: false }),
      supabase.from("customers").select("*"),
      supabase.from("vehicles").select("*"),
      supabase.from("payments").select("id, repair_order_id, amount"),
      supabase
        .from("cashflow_transactions")
        .select("*")
        .order("transaction_date", { ascending: false }),
    ]);

    if (roRes.error) throw new Error(roRes.error.message);
    if (cRes.error) throw new Error(cRes.error.message);
    if (vRes.error) throw new Error(vRes.error.message);
    if (pRes.error) throw new Error(pRes.error.message);
    if (cfRes.error) throw new Error(cfRes.error.message);

    repairOrders = (roRes.data ?? []) as RepairOrder[];
    customers = (cRes.data ?? []) as Customer[];
    vehicles = (vRes.data ?? []) as Vehicle[];
    payments = (pRes.data ?? []) as Payment[];
    rawTransactions = (cfRes.data ?? []) as CashflowTransaction[];
  }

  const cMap = new Map(customers.map((c) => [c.id, c]));
  const vMap = new Map(vehicles.map((v) => [v.id, v]));
  const roMap = new Map(repairOrders.map((r) => [r.id, r]));

  const payStats = new Map<string, { count: number; total: number }>();
  for (const p of payments) {
    const cur = payStats.get(p.repair_order_id) ?? { count: 0, total: 0 };
    cur.count += 1;
    cur.total += Number(p.amount);
    payStats.set(p.repair_order_id, cur);
  }

  const orderDebts: RepairOrderDebtItem[] = [];
  const custDebtMap = new Map<string, CustomerDebtSummary>();

  let totalReceivable = 0;
  let totalPaid = 0;
  let totalDebt = 0;
  let unpaidOrdersCount = 0;

  for (const ro of repairOrders) {
    if (ro.status === "cancelled") continue;

    const totalAmount = Number(ro.total_amount);
    const pStat = payStats.get(ro.id);
    const paidAmount = pStat ? pStat.total : Number(ro.paid_amount);

    if (totalAmount <= 0 && paidAmount <= 0) continue;

    const remainingAmount = Math.max(0, totalAmount - paidAmount);
    const paymentStatus = resolvePaymentStatus(totalAmount, paidAmount);

    totalReceivable += totalAmount;
    totalPaid += paidAmount;
    totalDebt += remainingAmount;
    if (remainingAmount > 0) unpaidOrdersCount += 1;

    const cust = cMap.get(ro.customer_id);
    const veh = vMap.get(ro.vehicle_id);

    orderDebts.push({
      repair_order_id: ro.id,
      repair_order_code: ro.code,
      status: ro.status,
      payment_status: paymentStatus,
      received_at: ro.received_at,
      delivered_at: ro.delivered_at ?? null,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      remaining_amount: remainingAmount,
      payment_count: pStat?.count ?? 0,
      customer: cust
        ? {
            id: cust.id,
            code: cust.code,
            full_name: cust.full_name,
            phone: cust.phone,
          }
        : {
            id: ro.customer_id,
            code: "N/A",
            full_name: "Khách không xác định",
            phone: "",
          },
      vehicle: veh
        ? {
            id: veh.id,
            license_plate: veh.license_plate,
            brand: veh.brand,
            model: veh.model,
          }
        : {
            id: ro.vehicle_id,
            license_plate: "N/A",
            brand: "",
            model: "",
          },
    });

    const cSummary = custDebtMap.get(ro.customer_id) ?? {
      customer_id: ro.customer_id,
      customer_code: cust?.code ?? "N/A",
      full_name: cust?.full_name ?? "Khách không xác định",
      phone: cust?.phone ?? "",
      order_count: 0,
      total_amount: 0,
      paid_amount: 0,
      remaining_amount: 0,
    };
    cSummary.order_count += 1;
    cSummary.total_amount += totalAmount;
    cSummary.paid_amount += paidAmount;
    cSummary.remaining_amount += remainingAmount;
    custDebtMap.set(ro.customer_id, cSummary);
  }

  let totalIncome = 0;
  let totalExpense = 0;
  const transactions: CashflowTransactionWithRelations[] = rawTransactions
    .map((raw) => {
      const tx = normalizeCashflow(raw);
      if (tx.tx_type === "income") totalIncome += tx.amount;
      else totalExpense += tx.amount;

      const ro = tx.repair_order_id ? roMap.get(tx.repair_order_id) : undefined;
      const cust = ro ? cMap.get(ro.customer_id) : undefined;
      const veh = ro ? vMap.get(ro.vehicle_id) : undefined;

      return {
        ...tx,
        repair_order: ro
          ? {
              id: ro.id,
              code: ro.code,
              license_plate: veh?.license_plate ?? "N/A",
              customer_name: cust?.full_name ?? "Khách lẻ",
            }
          : null,
      };
    })
    .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));

  const customerDebts = Array.from(custDebtMap.values()).sort(
    (a, b) => b.remaining_amount - a.remaining_amount
  );

  orderDebts.sort((a, b) => {
    if (b.remaining_amount !== a.remaining_amount) {
      return b.remaining_amount - a.remaining_amount;
    }
    return b.received_at.localeCompare(a.received_at);
  });

  return {
    summary: {
      totalIncome,
      totalExpense,
      cashBalance: totalIncome - totalExpense,
      totalReceivable,
      totalPaid,
      totalDebt,
      unpaidOrdersCount,
    },
    transactions,
    orderDebts,
    customerDebts,
  };
}

export async function getPaymentReceiptForExport(
  repairOrderId: string
): Promise<PaymentReceiptExportBundle | null> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const ro = store.repairOrders.find((r) => r.id === repairOrderId);
    if (!ro) return null;

    const customer = store.customers.find((c) => c.id === ro.customer_id);
    const vehicle = store.vehicles.find((v) => v.id === ro.vehicle_id);
    if (!customer || !vehicle) return null;

    const quotes = store.quotations
      .filter((q) => q.repair_order_id === repairOrderId)
      .sort((a, b) => a.version_number - b.version_number);
    const qMap = new Map(quotes.map((q) => [q.id, q]));

    const approvedItems = store.quotationItems
      .filter(
        (i) => qMap.has(i.quotation_id) && i.approval_status === "approved"
      )
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((i) => {
        const q = qMap.get(i.quotation_id);
        return {
          item_code: i.item_code,
          item_name: i.item_name,
          item_type: i.item_type,
          unit: i.unit,
          quantity: Number(i.quantity),
          unit_price: Number(i.unit_price),
          line_total: Number(i.line_total),
          quotation_code: q?.code ?? "",
          is_supplementary: Boolean(q?.is_supplementary),
        };
      });

    const payments = store.payments
      .filter((p) => p.repair_order_id === repairOrderId)
      .sort((a, b) => a.payment_date.localeCompare(b.payment_date))
      .map(normalizePayment);

    return {
      repairOrder: {
        ...ro,
        total_amount: Number(ro.total_amount),
        paid_amount: Number(ro.paid_amount),
      },
      customer,
      vehicle,
      approvedItems,
      payments,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: ro, error: rErr } = await supabase
    .from("repair_orders")
    .select("*")
    .eq("id", repairOrderId)
    .maybeSingle();

  if (rErr) throw new Error(rErr.message);
  if (!ro) return null;

  const [
    { data: customer, error: cErr },
    { data: vehicle, error: vErr },
    { data: quotes, error: qErr },
    { data: payments, error: pErr },
  ] = await Promise.all([
    supabase.from("customers").select("*").eq("id", ro.customer_id).single(),
    supabase.from("vehicles").select("*").eq("id", ro.vehicle_id).single(),
    supabase
      .from("quotations")
      .select("*")
      .eq("repair_order_id", repairOrderId)
      .order("version_number", { ascending: true }),
    supabase
      .from("payments")
      .select("*")
      .eq("repair_order_id", repairOrderId)
      .order("payment_date", { ascending: true }),
  ]);

  if (cErr || !customer) throw new Error(cErr?.message ?? "Thiếu thông tin khách.");
  if (vErr || !vehicle) throw new Error(vErr?.message ?? "Thiếu thông tin xe.");
  if (qErr) throw new Error(qErr.message);
  if (pErr) throw new Error(pErr.message);

  const qList = (quotes ?? []) as Quotation[];
  const qMap = new Map(qList.map((q) => [q.id, q]));
  const qIds = qList.map((q) => q.id);

  let approvedItems: PaymentReceiptExportBundle["approvedItems"] = [];
  if (qIds.length > 0) {
    const { data: qItems, error: qiErr } = await supabase
      .from("quotation_items")
      .select("*")
      .in("quotation_id", qIds)
      .eq("approval_status", "approved")
      .order("created_at", { ascending: true });
    if (qiErr) throw new Error(qiErr.message);

    approvedItems = ((qItems ?? []) as QuotationItem[]).map((i) => {
      const q = qMap.get(i.quotation_id);
      return {
        item_code: i.item_code,
        item_name: i.item_name,
        item_type: i.item_type,
        unit: i.unit,
        quantity: Number(i.quantity),
        unit_price: Number(i.unit_price),
        line_total: Number(i.line_total),
        quotation_code: q?.code ?? "",
        is_supplementary: Boolean(q?.is_supplementary),
      };
    });
  }

  return {
    repairOrder: {
      ...(ro as RepairOrder),
      total_amount: Number(ro.total_amount),
      paid_amount: Number(ro.paid_amount),
    },
    customer: customer as Customer,
    vehicle: vehicle as Vehicle,
    approvedItems,
    payments: ((payments ?? []) as Payment[]).map(normalizePayment),
  };
}

export function matchDebtSearch(
  item: RepairOrderDebtItem,
  query: string
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const qPlate = normalizeLicensePlate(q);
  return (
    item.repair_order_code.toLowerCase().includes(q) ||
    item.customer.full_name.toLowerCase().includes(q) ||
    item.customer.phone.includes(q) ||
    item.vehicle.license_plate.toLowerCase().includes(q) ||
    (qPlate.length >= 2 &&
      normalizeLicensePlate(item.vehicle.license_plate).includes(qPlate)) ||
    `${item.vehicle.brand} ${item.vehicle.model}`.toLowerCase().includes(q)
  );
}
