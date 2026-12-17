"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import {
  addInspectionItem,
  createRepairOrder,
  deleteInspectionItem,
  updateRepairOrderStatus,
} from "@/lib/repositories/receptions-repo";
import {
  inspectionItemSchema,
  receptionSchema,
} from "@/lib/validations/workshop";
import type {
  ActionResult,
  InspectionItem,
  RepairOrder,
  RepairOrderStatus,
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

export async function createReceptionAction(
  payload: unknown
): Promise<ActionResult<RepairOrder>> {
  const parsed = receptionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Thông tin tiếp nhận xe không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("receptions:manage");
    const created = await createRepairOrder(parsed.data);
    revalidatePath("/");
    revalidatePath("/appointments");
    revalidatePath("/receptions");
    revalidatePath("/vehicles");
    revalidatePath(`/customers/${created.customer_id}`);
    return {
      ok: true,
      data: created,
      message: `Đã mở hồ sơ tiếp nhận ${created.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể tiếp nhận xe lúc này.",
    };
  }
}

export async function updateReceptionStatusAction(
  id: string,
  nextStatus: Extract<RepairOrderStatus, "received" | "inspecting" | "cancelled">
): Promise<ActionResult<RepairOrder>> {
  try {
    await requirePermission("receptions:manage");
    const updated = await updateRepairOrderStatus(id, nextStatus);
    revalidatePath("/");
    revalidatePath("/receptions");
    revalidatePath(`/receptions/${id}`);
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật trạng thái hồ sơ ${updated.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể cập nhật trạng thái.",
    };
  }
}

export async function addInspectionItemAction(
  repairOrderId: string,
  payload: unknown
): Promise<ActionResult<InspectionItem>> {
  const parsed = inspectionItemSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Nội dung kiểm tra xe chưa hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("inspections:manage");
    const created = await addInspectionItem(repairOrderId, parsed.data);
    revalidatePath("/");
    revalidatePath("/receptions");
    revalidatePath(`/receptions/${repairOrderId}`);
    return {
      ok: true,
      data: created,
      message: "Đã ghi nhận hạng mục kiểm tra xe.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể lưu kết quả kiểm tra xe.",
    };
  }
}

export async function deleteInspectionItemAction(
  repairOrderId: string,
  itemId: string
): Promise<ActionResult<null>> {
  try {
    await requirePermission("inspections:manage");
    await deleteInspectionItem(repairOrderId, itemId);
    revalidatePath("/receptions");
    revalidatePath(`/receptions/${repairOrderId}`);
    return {
      ok: true,
      data: null,
      message: "Đã xóa hạng mục kiểm tra.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể xóa hạng mục kiểm tra.",
    };
  }
}
