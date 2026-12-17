"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import {
  assignTechnicianToTask,
  completeVehicleHandover,
  createTechnician,
  recordTaskQcResult,
  syncWorkOrderFromApprovedQuotations,
  toggleTechnicianActive,
  updateWorkOrderTaskStatus,
} from "@/lib/repositories/work-orders-repo";
import {
  handoverSchema,
  qcFailSchema,
  technicianSchema,
} from "@/lib/validations/workshop";
import type {
  ActionResult,
  RepairOrder,
  Technician,
  WorkOrderTask,
  WorkOrderTaskStatus,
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

function revalidateWorkOrderPaths(repairOrderId?: string) {
  revalidatePath("/");
  revalidatePath("/work-orders");
  revalidatePath("/receptions");
  revalidatePath("/quotations");
  if (repairOrderId) {
    revalidatePath(`/receptions/${repairOrderId}`);
  }
}

export async function syncWorkOrderAction(
  repairOrderId: string
): Promise<
  ActionResult<{
    work_order_code: string;
    added_count: number;
    total_tasks: number;
  }>
> {
  try {
    await requirePermission("work_orders:manage");
    const res = await syncWorkOrderFromApprovedQuotations(repairOrderId);
    revalidateWorkOrderPaths(repairOrderId);
    return {
      ok: true,
      data: res,
      message:
        res.added_count > 0
          ? `Đã đồng bộ ${res.added_count} hạng mục vào lệnh ${res.work_order_code}.`
          : `Lệnh sửa chữa ${res.work_order_code} đã đồng bộ đầy đủ hạng mục duyệt.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể lập hoặc đồng bộ lệnh sửa chữa.",
    };
  }
}

export async function assignTechnicianAction(
  taskId: string,
  repairOrderId: string,
  technicianId: string | null
): Promise<ActionResult<WorkOrderTask>> {
  try {
    await requirePermission("work_orders:manage");
    const updated = await assignTechnicianToTask(taskId, technicianId);
    revalidateWorkOrderPaths(repairOrderId);
    return {
      ok: true,
      data: updated,
      message: technicianId
        ? "Đã phân công kỹ thuật viên phụ trách hạng mục."
        : "Đã bỏ phân công kỹ thuật viên.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể phân công kỹ thuật viên.",
    };
  }
}

export async function updateTaskStatusAction(
  taskId: string,
  repairOrderId: string,
  taskStatus: Extract<
    WorkOrderTaskStatus,
    "pending" | "in_progress" | "completed"
  >,
  workNotes?: string | null
): Promise<ActionResult<WorkOrderTask>> {
  try {
    await requirePermission("tasks:update_progress");
    const updated = await updateWorkOrderTaskStatus(
      taskId,
      taskStatus,
      workNotes
    );
    revalidateWorkOrderPaths(repairOrderId);
    return {
      ok: true,
      data: updated,
      message:
        taskStatus === "completed"
          ? "Đã đánh dấu hoàn thành sửa chữa hạng mục (chuyển chờ QC)."
          : taskStatus === "in_progress"
            ? "Đã chuyển hạng mục sang Đang sửa chữa."
            : "Đã đặt lại trạng thái Chờ làm.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể cập nhật tiến độ hạng mục.",
    };
  }
}

export async function recordTaskQcAction(
  taskId: string,
  repairOrderId: string,
  result: "passed" | "failed",
  qcNote?: string | null
): Promise<ActionResult<WorkOrderTask>> {
  if (result === "failed") {
    const parsed = qcFailSchema.safeParse({ qc_note: qcNote ?? "" });
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Vui lòng nhập lý do không đạt QC.",
        fieldErrors: extractFieldErrors(parsed.error.issues),
      };
    }
  }

  try {
    await requirePermission("qc:manage");
    const updated = await recordTaskQcResult(taskId, result, qcNote);
    revalidateWorkOrderPaths(repairOrderId);
    return {
      ok: true,
      data: updated,
      message:
        result === "passed"
          ? "Hạng mục đã đạt kiểm tra chất lượng (QC)."
          : "Đã yêu cầu làm lại hạng mục theo kết quả QC.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể ghi nhận kết quả kiểm tra chất lượng.",
    };
  }
}

export async function completeHandoverAction(
  repairOrderId: string,
  payload: unknown
): Promise<ActionResult<RepairOrder>> {
  const parsed = handoverSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Thông tin bàn giao xe không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("handover:manage");
    const updated = await completeVehicleHandover(repairOrderId, parsed.data);
    revalidateWorkOrderPaths(repairOrderId);
    return {
      ok: true,
      data: updated,
      message: `Đã xác nhận bàn giao xe cho hồ sơ ${updated.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể hoàn tất bàn giao xe.",
    };
  }
}

export async function createTechnicianAction(
  payload: unknown
): Promise<ActionResult<Technician>> {
  const parsed = technicianSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Thông tin kỹ thuật viên không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("work_orders:manage");
    const created = await createTechnician(parsed.data);
    revalidateWorkOrderPaths();
    return {
      ok: true,
      data: created,
      message: `Đã thêm kỹ thuật viên ${created.code} - ${created.full_name}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể thêm kỹ thuật viên mới.",
    };
  }
}

export async function toggleTechnicianAction(
  id: string,
  isActive: boolean
): Promise<ActionResult<Technician>> {
  try {
    await requirePermission("work_orders:manage");
    const updated = await toggleTechnicianActive(id, isActive);
    revalidateWorkOrderPaths();
    return {
      ok: true,
      data: updated,
      message: isActive
        ? `Đã kích hoạt lại KTV ${updated.full_name}.`
        : `Đã tạm ngưng phân công KTV ${updated.full_name}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể cập nhật trạng thái kỹ thuật viên.",
    };
  }
}
