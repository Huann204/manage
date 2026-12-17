"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import {
  createPart,
  createService,
  togglePartActive,
  toggleServiceActive,
  updatePart,
  updateService,
} from "@/lib/repositories/catalog-repo";
import {
  partCatalogSchema,
  serviceCatalogSchema,
} from "@/lib/validations/foundation";
import type {
  ActionResult,
  PartCatalogItem,
  ServiceCatalogItem,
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

export async function createServiceAction(
  payload: unknown
): Promise<ActionResult<ServiceCatalogItem>> {
  const parsed = serviceCatalogSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu dịch vụ không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("catalog:manage");
    const created = await createService(parsed.data);
    revalidatePath("/");
    revalidatePath("/catalog/services");
    return {
      ok: true,
      data: created,
      message: `Đã thêm dịch vụ ${created.service_code} - ${created.name}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể thêm dịch vụ lúc này.",
    };
  }
}

export async function updateServiceAction(
  id: string,
  payload: unknown
): Promise<ActionResult<ServiceCatalogItem>> {
  const parsed = serviceCatalogSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu dịch vụ không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("catalog:manage");
    const updated = await updateService(id, parsed.data);
    revalidatePath("/");
    revalidatePath("/catalog/services");
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật dịch vụ ${updated.service_code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể cập nhật dịch vụ lúc này.",
    };
  }
}

export async function toggleServiceActiveAction(
  id: string,
  nextActive: boolean
): Promise<ActionResult<ServiceCatalogItem>> {
  try {
    await requirePermission("catalog:manage");
    const updated = await toggleServiceActive(id, nextActive);
    revalidatePath("/");
    revalidatePath("/catalog/services");
    return {
      ok: true,
      data: updated,
      message: nextActive
        ? `Đã kích hoạt lại dịch vụ ${updated.service_code}.`
        : `Đã ngừng sử dụng dịch vụ ${updated.service_code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể đổi trạng thái dịch vụ.",
    };
  }
}

export async function createPartAction(
  payload: unknown
): Promise<ActionResult<PartCatalogItem>> {
  const parsed = partCatalogSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu phụ tùng không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("catalog:manage");
    const created = await createPart(parsed.data);
    revalidatePath("/");
    revalidatePath("/catalog/parts");
    return {
      ok: true,
      data: created,
      message: `Đã thêm phụ tùng ${created.part_code} - ${created.name}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể thêm phụ tùng lúc này.",
    };
  }
}

export async function updatePartAction(
  id: string,
  payload: unknown
): Promise<ActionResult<PartCatalogItem>> {
  const parsed = partCatalogSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dữ liệu phụ tùng không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    await requirePermission("catalog:manage");
    const updated = await updatePart(id, parsed.data);
    revalidatePath("/");
    revalidatePath("/catalog/parts");
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật phụ tùng ${updated.part_code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể cập nhật phụ tùng lúc này.",
    };
  }
}

export async function togglePartActiveAction(
  id: string,
  nextActive: boolean
): Promise<ActionResult<PartCatalogItem>> {
  try {
    await requirePermission("catalog:manage");
    const updated = await togglePartActive(id, nextActive);
    revalidatePath("/");
    revalidatePath("/catalog/parts");
    return {
      ok: true,
      data: updated,
      message: nextActive
        ? `Đã kích hoạt lại phụ tùng ${updated.part_code}.`
        : `Đã ngừng sử dụng phụ tùng ${updated.part_code}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể đổi trạng thái phụ tùng.",
    };
  }
}
