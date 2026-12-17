-- Migration 001: Dữ liệu gốc (Khách hàng, Xe, Danh mục Dịch vụ & Phụ tùng)
-- Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Trigger tự động cập nhật cột updated_at khi bản ghi thay đổi
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Bảng Khách hàng
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  address TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_full_name ON public.customers (full_name);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers (phone);

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Bảng Phương tiện (Xe)
CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  license_plate TEXT NOT NULL,
  license_plate_norm TEXT NOT NULL UNIQUE,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER CHECK (year IS NULL OR (year BETWEEN 1980 AND 2035)),
  color TEXT,
  vin TEXT,
  last_odometer_km INTEGER CHECK (last_odometer_km IS NULL OR last_odometer_km >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_customer_id ON public.vehicles (customer_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_brand_model ON public.vehicles (brand, model);

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON public.vehicles;
CREATE TRIGGER trg_vehicles_updated_at
  BEFORE UPDATE ON public.vehicles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Bảng Danh mục Dịch vụ (Tiền công chuẩn phục vụ báo giá)
CREATE TABLE IF NOT EXISTS public.service_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  standard_price NUMERIC(14, 0) NOT NULL CHECK (standard_price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_catalog_category ON public.service_catalog (category);
CREATE INDEX IF NOT EXISTS idx_service_catalog_active ON public.service_catalog (is_active);

DROP TRIGGER IF EXISTS trg_service_catalog_updated_at ON public.service_catalog;
CREATE TRIGGER trg_service_catalog_updated_at
  BEFORE UPDATE ON public.service_catalog
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Bảng Danh mục Phụ tùng (Lưu thông tin & đơn giá tham khảo, KHÔNG quản lý tồn kho)
CREATE TABLE IF NOT EXISTS public.part_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  part_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  unit TEXT NOT NULL,
  reference_price NUMERIC(14, 0) NOT NULL CHECK (reference_price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_part_catalog_category ON public.part_catalog (category);
CREATE INDEX IF NOT EXISTS idx_part_catalog_active ON public.part_catalog (is_active);

DROP TRIGGER IF EXISTS trg_part_catalog_updated_at ON public.part_catalog;
CREATE TRIGGER trg_part_catalog_updated_at
  BEFORE UPDATE ON public.part_catalog
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. Cấp quyền truy cập Data API và chính sách RLS tạm thời cho Giai đoạn 1
-- (Chưa tích hợp Đăng nhập/Phân quyền Auth; sẽ siết chặt theo vai trò khi thêm Auth)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.customers,
  public.vehicles,
  public.service_catalog,
  public.part_catalog
TO anon, authenticated;

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.part_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "phase1_full_access_customers" ON public.customers;
CREATE POLICY "phase1_full_access_customers" ON public.customers
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase1_full_access_vehicles" ON public.vehicles;
CREATE POLICY "phase1_full_access_vehicles" ON public.vehicles
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase1_full_access_service_catalog" ON public.service_catalog;
CREATE POLICY "phase1_full_access_service_catalog" ON public.service_catalog
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase1_full_access_part_catalog" ON public.part_catalog;
CREATE POLICY "phase1_full_access_part_catalog" ON public.part_catalog
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

