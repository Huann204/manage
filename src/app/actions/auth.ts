"use server";

import { revalidatePath } from "next/cache";
import { verifyPassword } from "@/lib/auth/password";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth/session";
import {
  findUserByUsername,
  touchUserLastLogin,
} from "@/lib/repositories/users-repo";
import { loginSchema } from "@/lib/validations/workshop";
import type { ActionResult, AppUser } from "@/types/domain";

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

export async function loginAction(
  payload: unknown
): Promise<ActionResult<AppUser>> {
  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Thông tin đăng nhập không hợp lệ.",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  try {
    const record = await findUserByUsername(parsed.data.username);
    if (!record || !verifyPassword(parsed.data.password, record.password_hash)) {
      return {
        ok: false,
        error: "Tên đăng nhập hoặc mật khẩu không đúng.",
      };
    }

    if (!record.is_active) {
      return {
        ok: false,
        error:
          "Tài khoản này đang tạm khóa. Vui lòng liên hệ Quản lý xưởng (Admin).",
      };
    }

    const { password_hash: _ignored, ...safeUser } = record;
    await setSessionCookie(safeUser);
    await touchUserLastLogin(safeUser.id);
    revalidatePath("/", "layout");

    return {
      ok: true,
      data: safeUser,
      message: `Chào mừng ${safeUser.full_name} đăng nhập hệ thống.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Không thể đăng nhập lúc này.",
    };
  }
}

export async function logoutAction(): Promise<ActionResult<null>> {
  await clearSessionCookie();
  revalidatePath("/", "layout");
  return {
    ok: true,
    data: null,
    message: "Đã đăng xuất khỏi hệ thống.",
  };
}
