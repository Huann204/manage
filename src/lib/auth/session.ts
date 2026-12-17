import { cookies } from "next/headers";
import { hasPermission, type Permission } from "@/lib/auth/permissions";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/session-token";
import { findUserById } from "@/lib/repositories/users-repo";
import { USER_ROLE_META, type AppUser } from "@/types/domain";

export async function setSessionCookie(user: AppUser): Promise<void> {
  const token = await signSessionToken({
    sub: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AppUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    const user = await findUserById(payload.sub);
    if (!user || !user.is_active) return null;

    return user;
  } catch {
    // An toàn khi Next.js prerender static routes như /_not-found
    return null;
  }
}

export async function requirePermission(
  permission: Permission
): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }
  if (!hasPermission(user.role, permission)) {
    throw new Error(
      `Bạn không có quyền thực hiện thao tác này (Vai trò: ${USER_ROLE_META[user.role].label}).`
    );
  }
  return user;
}
