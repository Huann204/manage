"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import { createVehicle, updateVehicle } from "@/lib/repositories/vehicles-repo";
import { vehicleSchema } from "@/lib/validations/foundation";
import type { ActionResult, VehicleWithCustomer } from "@/types/domain";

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

export async function createVehicleAction(
  payload: unknown
): Promise<ActionResult<VehicleWithCustomer>> {
  const parsed = vehicleSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Thông tin xe không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("customers:manage");
    const created = await createVehicle(parsed.data);
    revalidatePath("/");
    revalidatePath("/vehicles");
    revalidatePath("/customers");
    revalidatePath(`/customers/${created.customer_id}`);
    return {
      ok: true,
      data: created,
      message: `Đã đăng ký xe ${created.license_plate} (${created.brand} ${created.model}).`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể thêm phương tiện lúc này.",
    };
  }
}

export async function updateVehicleAction(
  id: string,
  payload: unknown
): Promise<ActionResult<VehicleWithCustomer>> {
  const parsed = vehicleSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Thông tin cập nhật không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("customers:manage");
    const updated = await updateVehicle(id, parsed.data);
    revalidatePath("/");
    revalidatePath("/vehicles");
    revalidatePath("/customers");
    revalidatePath(`/customers/${updated.customer_id}`);
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật thông tin xe ${updated.license_plate}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể cập nhật phương tiện lúc này.",
    };
  }
}
