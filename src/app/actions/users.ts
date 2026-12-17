"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/session";
import {
  createUser,
  resetUserPassword,
  toggleUserActive,
  updateUserRole,
} from "@/lib/repositories/users-repo";
import {
  createUserSchema,
  resetPasswordSchema,
} from "@/lib/validations/workshop";
import type { ActionResult, AppUser, UserRole } from "@/types/domain";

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

export async function createUserAction(
  payload: unknown
): Promise<ActionResult<AppUser>> {
  try {
    await requirePermission("users:manage");

    const parsed = createUserSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Thông tin tài khoản không hợp lệ.",
        fieldErrors: extractFieldErrors(parsed.error.issues),
      };
    }

    const created = await createUser(parsed.data);
    revalidatePath("/users");
    return {
      ok: true,
      data: created,
      message: `Đã tạo tài khoản "${created.username}" (${created.full_name}).`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể tạo tài khoản mới.",
    };
  }
}

export async function updateUserRoleAction(
  userId: string,
  nextRole: UserRole
): Promise<ActionResult<AppUser>> {
  try {
    const currentUser = await requirePermission("users:manage");
    if (currentUser.id === userId) {
      return {
        ok: false,
        error:
          "Không thể tự thay đổi vai trò của tài khoản đang đăng nhập để tránh mất quyền quản trị.",
      };
    }

    const updated = await updateUserRole(userId, nextRole);
    revalidatePath("/users");
    return {
      ok: true,
      data: updated,
      message: `Đã cập nhật vai trò cho ${updated.full_name}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể cập nhật vai trò.",
    };
  }
}

export async function toggleUserActiveAction(
  userId: string,
  nextActive: boolean
): Promise<ActionResult<AppUser>> {
  try {
    const currentUser = await requirePermission("users:manage");
    if (currentUser.id === userId) {
      return {
        ok: false,
        error: "Không thể tự khóa tài khoản Quản lý đang đăng nhập.",
      };
    }

    const updated = await toggleUserActive(userId, nextActive);
    revalidatePath("/users");
    return {
      ok: true,
      data: updated,
      message: nextActive
        ? `Đã mở khóa tài khoản ${updated.username}.`
        : `Đã tạm khóa tài khoản ${updated.username}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể đổi trạng thái tài khoản.",
    };
  }
}

export async function resetUserPasswordAction(
  userId: string,
  payload: unknown
): Promise<ActionResult<null>> {
  try {
    await requirePermission("users:manage");

    const parsed = resetPasswordSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Mật khẩu mới không hợp lệ.",
        fieldErrors: extractFieldErrors(parsed.error.issues),
      };
    }

    await resetUserPassword(userId, parsed.data.new_password);
    revalidatePath("/users");
    return {
      ok: true,
      data: null,
      message: "Đã đặt lại mật khẩu mới cho tài khoản.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Không thể đặt lại mật khẩu.",
    };
  }
}
