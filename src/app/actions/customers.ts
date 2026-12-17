"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import {
  createCustomer,
  updateCustomer,
} from "@/lib/repositories/customers-repo";
import { customerSchema } from "@/lib/validations/foundation";
import type { ActionResult, Customer } from "@/types/domain";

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

export async function createCustomerAction(
  payload: unknown
): Promise<ActionResult<Customer>> {
  const parsed = customerSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu khách hàng không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("customers:manage");
    const created = await createCustomer(parsed.data);
    revalidatePath("/");
    revalidatePath("/customers");
    revalidatePath("/vehicles");
    return {
      ok: true,
      data: created,
      message: `Đã thêm khách hàng ${created.full_name} (${created.code}).`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể thêm khách hàng lúc này.",
    };
  }
}

export async function updateCustomerAction(
  id: string,
  payload: unknown
): Promise<ActionResult<Customer>> {
  const parsed = customerSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("customers:manage");
    const updated = await updateCustomer(id, parsed.data);
    revalidatePath("/");
    revalidatePath("/customers");
    revalidatePath(`/customers/${id}`);
    revalidatePath("/vehicles");
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật thông tin khách hàng ${updated.full_name}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể cập nhật khách hàng lúc này.",
    };
  }
}
