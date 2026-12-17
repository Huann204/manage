import { hashPassword } from "@/lib/auth/password";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppUser, AppUserRecord, UserRole } from "@/types/domain";

export async function listUsers(): Promise<AppUser[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("app_users")
    .select(
      "id, username, full_name, role, phone, is_active, last_login_at, created_at, updated_at"
    )
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as AppUser[];
}

export async function findUserByUsername(
  username: string
): Promise<AppUserRecord | null> {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("app_users")
    .select("*")
    .eq("username", normalized)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as AppUserRecord | null) ?? null;
}

export async function findUserById(id: string): Promise<AppUser | null> {
  if (!id) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("app_users")
    .select(
      "id, username, full_name, role, phone, is_active, last_login_at, created_at, updated_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as AppUser | null) ?? null;
}

export async function touchUserLastLogin(id: string): Promise<void> {
  const now = new Date().toISOString();
  const supabase = await createSupabaseServerClient();
  await supabase
    .from("app_users")
    .update({ last_login_at: now })
    .eq("id", id);
}

export interface CreateUserRepoInput {
  username: string;
  full_name: string;
  role: UserRole;
  password: string;
  phone: string | null;
}

export async function createUser(input: CreateUserRepoInput): Promise<AppUser> {
  const normalizedUsername = input.username.trim().toLowerCase();
  const passwordHash = hashPassword(input.password);

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("app_users")
    .select("id")
    .eq("username", normalizedUsername)
    .maybeSingle();

  if (existing) {
    throw new Error(`Tên đăng nhập "${normalizedUsername}" đã tồn tại.`);
  }

  const { data, error } = await supabase
    .from("app_users")
    .insert({
      username: normalizedUsername,
      full_name: input.full_name,
      role: input.role,
      password_hash: passwordHash,
      phone: input.phone ?? null,
      is_active: true,
    })
    .select(
      "id, username, full_name, role, phone, is_active, last_login_at, created_at, updated_at"
    )
    .single();

  if (error) throw new Error(error.message);
  return data as AppUser;
}

export async function updateUserRole(
  id: string,
  role: UserRole
): Promise<AppUser> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("app_users")
    .update({ role })
    .eq("id", id)
    .select(
      "id, username, full_name, role, phone, is_active, last_login_at, created_at, updated_at"
    )
    .single();

  if (error) throw new Error(error.message);
  return data as AppUser;
}

export async function toggleUserActive(
  id: string,
  isActive: boolean
): Promise<AppUser> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("app_users")
    .update({ is_active: isActive })
    .eq("id", id)
    .select(
      "id, username, full_name, role, phone, is_active, last_login_at, created_at, updated_at"
    )
    .single();

  if (error) throw new Error(error.message);
  return data as AppUser;
}

export async function resetUserPassword(
  id: string,
  newPassword: string
): Promise<void> {
  const passwordHash = hashPassword(newPassword);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("app_users")
    .update({ password_hash: passwordHash })
    .eq("id", id);

  if (error) throw new Error(error.message);
}
