-- Migration 004: Lệnh sửa chữa, Kỹ thuật viên, Kiểm tra chất lượng (QC) & Bàn giao xe (Giai đoạn 3A)
-- Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô

-- 1. Bảng Kỹ thuật viên (technicians)
CREATE TABLE IF NOT EXISTS public.technicians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_technicians_is_active ON public.technicians (is_active);

DROP TRIGGER IF EXISTS trg_technicians_updated_at ON public.technicians;
CREATE TRIGGER trg_technicians_updated_at
  BEFORE UPDATE ON public.technicians
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Mở rộng bảng repair_orders cho thông tin Lệnh sửa chữa & Bàn giao xe
ALTER TABLE public.repair_orders
  ADD COLUMN IF NOT EXISTS work_order_code TEXT,
  ADD COLUMN IF NOT EXISTS work_order_created_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS handover_receiver_name TEXT,
  ADD COLUMN IF NOT EXISTS handover_odometer_km INTEGER,
  ADD COLUMN IF NOT EXISTS handover_notes TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_repair_orders_handover_odometer_km'
  ) THEN
    ALTER TABLE public.repair_orders
      ADD CONSTRAINT chk_repair_orders_handover_odometer_km
      CHECK (handover_odometer_km IS NULL OR handover_odometer_km >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_repair_orders_work_order_code
  ON public.repair_orders (work_order_code);

-- 3. Bảng Hạng mục Lệnh sửa chữa (work_order_tasks)
CREATE TABLE IF NOT EXISTS public.work_order_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repair_order_id UUID NOT NULL REFERENCES public.repair_orders(id) ON DELETE CASCADE,
  quotation_item_id UUID UNIQUE REFERENCES public.quotation_items(id) ON DELETE SET NULL,
  task_code TEXT NOT NULL,
  task_name TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('service', 'part')),
  unit TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
  technician_id UUID REFERENCES public.technicians(id) ON DELETE SET NULL,
  task_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (task_status IN ('pending', 'in_progress', 'completed', 'rework')),
  qc_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (qc_status IN ('pending', 'passed', 'failed')),
  qc_note TEXT,
  qc_checked_at TIMESTAMPTZ,
  rework_count INTEGER NOT NULL DEFAULT 0 CHECK (rework_count >= 0),
  work_notes TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_work_order_tasks_repair_order_id
  ON public.work_order_tasks (repair_order_id);
CREATE INDEX IF NOT EXISTS idx_work_order_tasks_technician_id
  ON public.work_order_tasks (technician_id);
CREATE INDEX IF NOT EXISTS idx_work_order_tasks_task_status
  ON public.work_order_tasks (task_status);
CREATE INDEX IF NOT EXISTS idx_work_order_tasks_qc_status
  ON public.work_order_tasks (qc_status);

DROP TRIGGER IF EXISTS trg_work_order_tasks_updated_at ON public.work_order_tasks;
CREATE TRIGGER trg_work_order_tasks_updated_at
  BEFORE UPDATE ON public.work_order_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Cấp quyền truy cập Data API và chính sách RLS Giai đoạn 3A
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.technicians,
  public.work_order_tasks
TO anon, authenticated;

ALTER TABLE public.technicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "phase3_full_access_technicians" ON public.technicians;
CREATE POLICY "phase3_full_access_technicians" ON public.technicians
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase3_full_access_work_order_tasks" ON public.work_order_tasks;
CREATE POLICY "phase3_full_access_work_order_tasks" ON public.work_order_tasks
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
