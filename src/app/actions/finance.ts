"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import {
  createManualCashflowTransaction,
  deleteManualCashflowTransaction,
  deleteRepairOrderPayment,
  recordRepairOrderPayment,
} from "@/lib/repositories/finance-repo";
import { cashflowSchema, paymentSchema } from "@/lib/validations/workshop";
import type {
  ActionResult,
  CashflowTransaction,
  Payment,
} from "@/types/domain";

function extractFieldErrors(
  issues: { path: PropertyKey[]; message: string }[]
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path[0] ? String(issue.path[0]) : "_form";
    if (!fieldErrors[key]) fieldErrors[key] = [];
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

function revalidateFinancePaths(repairOrderId?: string) {
  revalidatePath("/");
  revalidatePath("/finance");
  revalidatePath("/receptions");
  revalidatePath("/work-orders");
  revalidatePath("/customers");
  if (repairOrderId) {
    revalidatePath(`/receptions/${repairOrderId}`);
  }
}

export async function recordPaymentAction(
  payload: unknown
): Promise<ActionResult<Payment>> {
  const parsed = paymentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Thông tin thanh toán không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("finance:manage");
    const created = await recordRepairOrderPayment(parsed.data);
    revalidateFinancePaths(created.repair_order_id);
    return {
      ok: true,
      data: created,
      message: `Đã ghi nhận phiếu thanh toán ${created.code} (${new Intl.NumberFormat("vi-VN").format(created.amount)} đ).`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể ghi nhận thanh toán lúc này.",
    };
  }
}

export async function deletePaymentAction(
  paymentId: string
): Promise<ActionResult> {
  try {
    await requirePermission("finance:manage");
    const repairOrderId = await deleteRepairOrderPayment(paymentId);
    revalidateFinancePaths(repairOrderId);
    return {
      ok: true,
      data: undefined,
      message: "Đã hủy khoản thanh toán và cập nhật lại công nợ.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể xóa khoản thanh toán.",
    };
  }
}

export async function createCashflowAction(
  payload: unknown
): Promise<ActionResult<CashflowTransaction>> {
  const parsed = cashflowSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Thông tin phiếu thu/chi không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("finance:manage");
    const created = await createManualCashflowTransaction(parsed.data);
    revalidateFinancePaths();
    return {
      ok: true,
      data: created,
      message: `Đã ghi nhận ${created.tx_type === "income" ? "phiếu thu" : "phiếu chi"} ${created.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể tạo giao dịch sổ quỹ.",
    };
  }
}

export async function deleteCashflowAction(
  id: string
): Promise<ActionResult> {
  try {
    await requirePermission("finance:manage");
    await deleteManualCashflowTransaction(id);
    revalidateFinancePaths();
    return {
      ok: true,
      data: undefined,
      message: "Đã xóa giao dịch khỏi sổ quỹ.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể xóa giao dịch sổ quỹ.",
    };
  }
}
