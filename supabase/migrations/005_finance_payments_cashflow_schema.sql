-- Migration 005: Thanh toán lượt xe, Quỹ Thu - Chi & Theo dõi Công nợ (Giai đoạn 3B)
-- Hệ thống quản lý xưởng sửa chữa và bảo dưỡng ô tô

-- 1. Bảng Thanh toán sửa chữa (payments) - hỗ trợ đặt cọc & thanh toán nhiều lần
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  repair_order_id UUID NOT NULL REFERENCES public.repair_orders(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  amount NUMERIC(14, 0) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash'
    CHECK (payment_method IN ('cash', 'bank_transfer', 'card')),
  payment_kind TEXT NOT NULL DEFAULT 'partial'
    CHECK (payment_kind IN ('deposit', 'partial', 'final')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_repair_order_id
  ON public.payments (repair_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id
  ON public.payments (customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date
  ON public.payments (payment_date DESC);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Bảng Sổ quỹ Thu - Chi (cashflow_transactions)
CREATE TABLE IF NOT EXISTS public.cashflow_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('income', 'expense')),
  category TEXT NOT NULL,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  amount NUMERIC(14, 0) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash'
    CHECK (payment_method IN ('cash', 'bank_transfer', 'card')),
  description TEXT NOT NULL,
  repair_order_id UUID REFERENCES public.repair_orders(id) ON DELETE SET NULL,
  payment_id UUID UNIQUE REFERENCES public.payments(id) ON DELETE CASCADE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cashflow_tx_type
  ON public.cashflow_transactions (tx_type);
CREATE INDEX IF NOT EXISTS idx_cashflow_transaction_date
  ON public.cashflow_transactions (transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_cashflow_repair_order_id
  ON public.cashflow_transactions (repair_order_id);

DROP TRIGGER IF EXISTS trg_cashflow_transactions_updated_at ON public.cashflow_transactions;
CREATE TRIGGER trg_cashflow_transactions_updated_at
  BEFORE UPDATE ON public.cashflow_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Cấp quyền truy cập Data API và chính sách RLS Giai đoạn 3B
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.payments,
  public.cashflow_transactions
TO anon, authenticated;

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cashflow_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "phase3b_full_access_payments" ON public.payments;
CREATE POLICY "phase3b_full_access_payments" ON public.payments
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase3b_full_access_cashflow_transactions" ON public.cashflow_transactions;
CREATE POLICY "phase3b_full_access_cashflow_transactions" ON public.cashflow_transactions
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
