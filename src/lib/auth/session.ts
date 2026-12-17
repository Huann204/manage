import { cache } from "react";
import { cookies } from "next/headers";
import { hasPermission, type Permission } from "@/lib/auth/permissions";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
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

const getSessionPayload = cache(
  async (): Promise<SessionPayload | null> => {
    try {
      const cookieStore = await cookies();
      const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
      if (!token) return null;
      return await verifySessionToken(token);
    } catch {
      // An toàn khi Next.js prerender static routes như /_not-found
      return null;
    }
  }
);

/**
 * Fast request-cached session reader for page rendering and navigation UI.
 * Avoids redundant `app_users` DB round-trips on every Server Component render.
 */
export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const payload = await getSessionPayload();
  if (!payload) return null;

  return {
    id: payload.sub,
    username: payload.username,
    full_name: payload.full_name,
    role: payload.role,
    phone: null,
    is_active: true,
    last_login_at: null,
    created_at: "",
    updated_at: "",
  };
});

/**
 * Strict DB-backed user lookup for mutations/writes so revoked or role-changed
 * accounts are rejected immediately.
 */
export const getVerifiedCurrentUser = cache(
  async (): Promise<AppUser | null> => {
    try {
      const payload = await getSessionPayload();
      if (!payload) return null;

      const user = await findUserById(payload.sub);
      if (!user || !user.is_active) return null;

      return user;
    } catch {
      return null;
    }
  }
);

export async function requirePermission(
  permission: Permission
): Promise<AppUser> {
  const user = await getVerifiedCurrentUser();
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
