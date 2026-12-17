-- Migration 002: Quy trình Lịch hẹn, Tiếp nhận xe & Kiểm tra tình trạng xe (Giai đoạn 2A)
-- Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô

-- 1. Bảng Lịch hẹn (appointments)
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  service_request TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'checked_in', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointments_scheduled_at ON public.appointments (scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON public.appointments (status);
CREATE INDEX IF NOT EXISTS idx_appointments_customer_id ON public.appointments (customer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_vehicle_id ON public.appointments (vehicle_id);

DROP TRIGGER IF EXISTS trg_appointments_updated_at ON public.appointments;
CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Bảng Hồ sơ Lượt xe / Phiếu tiếp nhận & sửa chữa (repair_orders)
CREATE TABLE IF NOT EXISTS public.repair_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  appointment_id UUID UNIQUE REFERENCES public.appointments(id) ON DELETE SET NULL,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  odometer_km INTEGER NOT NULL CHECK (odometer_km >= 0),
  fuel_level TEXT NOT NULL DEFAULT '1/2'
    CHECK (fuel_level IN ('E', '1/4', '1/2', '3/4', 'F')),
  customer_request TEXT NOT NULL,
  initial_condition TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received'
    CHECK (
      status IN (
        'received',
        'inspecting',
        'quoted',
        'repairing',
        'qc_pending',
        'ready_for_delivery',
        'delivered',
        'cancelled'
      )
    ),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'partial', 'paid')),
  total_amount NUMERIC(14, 0) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  paid_amount NUMERIC(14, 0) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  delivered_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_repair_orders_received_at ON public.repair_orders (received_at DESC);
CREATE INDEX IF NOT EXISTS idx_repair_orders_status ON public.repair_orders (status);
CREATE INDEX IF NOT EXISTS idx_repair_orders_customer_id ON public.repair_orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_repair_orders_vehicle_id ON public.repair_orders (vehicle_id);

DROP TRIGGER IF EXISTS trg_repair_orders_updated_at ON public.repair_orders;
CREATE TRIGGER trg_repair_orders_updated_at
  BEFORE UPDATE ON public.repair_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Bảng Hạng mục Kiểm tra xe (inspection_items)
CREATE TABLE IF NOT EXISTS public.inspection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repair_order_id UUID NOT NULL REFERENCES public.repair_orders(id) ON DELETE CASCADE,
  system_area TEXT NOT NULL,
  finding TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium'
    CHECK (severity IN ('low', 'medium', 'high')),
  recommended_action TEXT NOT NULL,
  suggested_service_id UUID REFERENCES public.service_catalog(id) ON DELETE SET NULL,
  suggested_part_id UUID REFERENCES public.part_catalog(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inspection_items_repair_order_id ON public.inspection_items (repair_order_id);

DROP TRIGGER IF EXISTS trg_inspection_items_updated_at ON public.inspection_items;
CREATE TRIGGER trg_inspection_items_updated_at
  BEFORE UPDATE ON public.inspection_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Cấp quyền truy cập Data API và chính sách RLS Giai đoạn 2A
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.appointments,
  public.repair_orders,
  public.inspection_items
TO anon, authenticated;

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inspection_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "phase2_full_access_appointments" ON public.appointments;
CREATE POLICY "phase2_full_access_appointments" ON public.appointments
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase2_full_access_repair_orders" ON public.repair_orders;
CREATE POLICY "phase2_full_access_repair_orders" ON public.repair_orders
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase2_full_access_inspection_items" ON public.inspection_items;
CREATE POLICY "phase2_full_access_inspection_items" ON public.inspection_items
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
