-- Migration 003: Báo giá (Chính & Bổ sung) và Chi tiết duyệt từng hạng mục (Giai đoạn 2B)
-- Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô

-- 1. Bảng Báo giá (quotations)
CREATE TABLE IF NOT EXISTS public.quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  repair_order_id UUID NOT NULL REFERENCES public.repair_orders(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1 CHECK (version_number >= 1),
  is_supplementary BOOLEAN NOT NULL DEFAULT FALSE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'sent', 'finalized')),
  total_quoted NUMERIC(14, 0) NOT NULL DEFAULT 0 CHECK (total_quoted >= 0),
  total_approved NUMERIC(14, 0) NOT NULL DEFAULT 0 CHECK (total_approved >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (repair_order_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_quotations_repair_order_id ON public.quotations (repair_order_id);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON public.quotations (status);

DROP TRIGGER IF EXISTS trg_quotations_updated_at ON public.quotations;
CREATE TRIGGER trg_quotations_updated_at
  BEFORE UPDATE ON public.quotations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Bảng Chi tiết Báo giá (quotation_items) - Lưu snapshot đơn giá tại thời điểm lập
CREATE TABLE IF NOT EXISTS public.quotation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('service', 'part')),
  service_id UUID REFERENCES public.service_catalog(id) ON DELETE SET NULL,
  part_id UUID REFERENCES public.part_catalog(id) ON DELETE SET NULL,
  item_code TEXT NOT NULL,
  item_name TEXT NOT NULL,
  unit TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(14, 0) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(14, 0) NOT NULL CHECK (line_total >= 0),
  approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  approval_note TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id ON public.quotation_items (quotation_id);
CREATE INDEX IF NOT EXISTS idx_quotation_items_approval_status ON public.quotation_items (approval_status);

DROP TRIGGER IF EXISTS trg_quotation_items_updated_at ON public.quotation_items;
CREATE TRIGGER trg_quotation_items_updated_at
  BEFORE UPDATE ON public.quotation_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Cấp quyền truy cập Data API và chính sách RLS Giai đoạn 2B
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.quotations,
  public.quotation_items
TO anon, authenticated;

ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "phase2b_full_access_quotations" ON public.quotations;
CREATE POLICY "phase2b_full_access_quotations" ON public.quotations
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase2b_full_access_quotation_items" ON public.quotation_items;
CREATE POLICY "phase2b_full_access_quotation_items" ON public.quotation_items
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
