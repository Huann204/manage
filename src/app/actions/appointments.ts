"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import {
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
} from "@/lib/repositories/appointments-repo";
import { appointmentSchema } from "@/lib/validations/workshop";
import type {
  ActionResult,
  Appointment,
  AppointmentStatus,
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

export async function createAppointmentAction(
  payload: unknown
): Promise<ActionResult<Appointment>> {
  const parsed = appointmentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Thông tin lịch hẹn không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("appointments:manage");
    const created = await createAppointment(parsed.data);
    revalidatePath("/");
    revalidatePath("/appointments");
    return {
      ok: true,
      data: created,
      message: `Đã tạo lịch hẹn ${created.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể tạo lịch hẹn lúc này.",
    };
  }
}

export async function updateAppointmentAction(
  id: string,
  payload: unknown
): Promise<ActionResult<Appointment>> {
  const parsed = appointmentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Thông tin cập nhật không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("appointments:manage");
    const updated = await updateAppointment(id, parsed.data);
    revalidatePath("/");
    revalidatePath("/appointments");
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật lịch hẹn ${updated.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể cập nhật lịch hẹn lúc này.",
    };
  }
}

export async function updateAppointmentStatusAction(
  id: string,
  nextStatus: AppointmentStatus
): Promise<ActionResult<Appointment>> {
  try {
    await requirePermission("appointments:manage");
    const updated = await updateAppointmentStatus(id, nextStatus);
    revalidatePath("/");
    revalidatePath("/appointments");
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật trạng thái lịch hẹn ${updated.code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể đổi trạng thái lịch hẹn.",
    };
  }
}
