"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import {
  addQuotationItem,
  createQuotation,
  deleteQuotationItem,
  updateQuotationItem,
  updateQuotationItemApproval,
  updateQuotationStatus,
} from "@/lib/repositories/quotations-repo";
import {
  createQuotationSchema,
  quotationItemSchema,
  updateItemApprovalSchema,
} from "@/lib/validations/workshop";
import type {
  ActionResult,
  Quotation,
  QuotationItem,
  QuotationStatus,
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

function revalidateQuotationPaths(repairOrderId?: string) {
  revalidatePath("/");
  revalidatePath("/quotations");
  revalidatePath("/receptions");
  if (repairOrderId) {
    revalidatePath(`/receptions/${repairOrderId}`);
  }
}

export async function createQuotationAction(
  payload: unknown
): Promise<ActionResult<Quotation>> {
  const parsed = createQuotationSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Thông tin báo giá không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("quotations:manage");
    const created = await createQuotation(parsed.data);
    revalidateQuotationPaths(created.repair_order_id);
    return {
      ok: true,
      data: created,
      message: `Đã lập ${created.is_supplementary ? "báo giá bổ sung" : "báo giá chính"} ${created.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể lập báo giá lúc này.",
    };
  }
}

export async function addQuotationItemAction(
  quotationId: string,
  repairOrderId: string,
  payload: unknown
): Promise<ActionResult<QuotationItem>> {
  const parsed = quotationItemSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Hạng mục báo giá không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("quotations:manage");
    const created = await addQuotationItem(quotationId, parsed.data);
    revalidateQuotationPaths(repairOrderId);
    return {
      ok: true,
      data: created,
      message: `Đã thêm hạng mục "${created.item_name}" vào báo giá.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể thêm hạng mục báo giá.",
    };
  }
}

export async function updateQuotationItemAction(
  quotationId: string,
  itemId: string,
  repairOrderId: string,
  payload: unknown
): Promise<ActionResult<QuotationItem>> {
  const parsed = quotationItemSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Thông tin hạng mục không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("quotations:manage");
    const updated = await updateQuotationItem(quotationId, itemId, parsed.data);
    revalidateQuotationPaths(repairOrderId);
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật hạng mục "${updated.item_name}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể cập nhật hạng mục.",
    };
  }
}

export async function deleteQuotationItemAction(
  quotationId: string,
  itemId: string,
  repairOrderId: string
): Promise<ActionResult<null>> {
  try {
    await requirePermission("quotations:manage");
    await deleteQuotationItem(quotationId, itemId);
    revalidateQuotationPaths(repairOrderId);
    return {
      ok: true,
      data: null,
      message: "Đã xóa hạng mục khỏi báo giá.",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Không thể xóa hạng mục.",
    };
  }
}

export async function updateQuotationItemApprovalAction(
  quotationId: string,
  itemId: string,
  repairOrderId: string,
  payload: unknown
): Promise<ActionResult<QuotationItem>> {
  const parsed = updateItemApprovalSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Trạng thái duyệt không hợp lệ.",
    };
  }

  try {
    await requirePermission("quotations:manage");
    const updated = await updateQuotationItemApproval(
      quotationId,
      itemId,
      parsed.data.approval_status,
      parsed.data.approval_note
    );
    revalidateQuotationPaths(repairOrderId);

    const label =
      updated.approval_status === "approved"
        ? "Khách đồng ý"
        : updated.approval_status === "rejected"
        ? "Khách từ chối"
        : "Chờ duyệt";

    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật "${updated.item_name}": ${label}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể cập nhật trạng thái duyệt.",
    };
  }
}

export async function updateQuotationStatusAction(
  quotationId: string,
  repairOrderId: string,
  status: QuotationStatus
): Promise<ActionResult<Quotation>> {
  try {
    await requirePermission("quotations:manage");
    const updated = await updateQuotationStatus(quotationId, status);
    revalidateQuotationPaths(repairOrderId);
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật trạng thái báo giá ${updated.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể đổi trạng thái báo giá.",
    };
  }
}
