-- Migration 006: Tài khoản đăng nhập & Phân quyền theo vai trò (Auth + RBAC)
-- Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô

CREATE TABLE IF NOT EXISTS public.app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL
    CHECK (role IN ('admin', 'advisor', 'technician', 'cashier')),
  password_hash TEXT NOT NULL,
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_users_username ON public.app_users (username);
CREATE INDEX IF NOT EXISTS idx_app_users_role ON public.app_users (role);
CREATE INDEX IF NOT EXISTS idx_app_users_is_active ON public.app_users (is_active);

DROP TRIGGER IF EXISTS trg_app_users_updated_at ON public.app_users;
CREATE TRIGGER trg_app_users_updated_at
  BEFORE UPDATE ON public.app_users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Cấp quyền truy cập Data API và chính sách RLS Giai đoạn 4
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.app_users TO anon, authenticated;

ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "phase4_full_access_app_users" ON public.app_users;
CREATE POLICY "phase4_full_access_app_users" ON public.app_users
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
