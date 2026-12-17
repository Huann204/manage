-- Dữ liệu mẫu Giai đoạn 3B: Thanh toán đặt cọc, Quỹ Thu - Chi & Công nợ khách hàng

-- 1. Khoản thanh toán đặt cọc mẫu cho HS-202612-001 (khách trả 1 phần để theo dõi công nợ còn lại)
INSERT INTO public.payments (
  id,
  code,
  repair_order_id,
  customer_id,
  payment_date,
  amount,
  payment_method,
  payment_kind,
  notes
)
VALUES (
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  'TT-202612-001',
  '66666666-6666-4666-8666-666666666601',
  '11111111-1111-4111-8111-111111111101',
  '2026-12-17T09:10:00+07:00',
  1500000,
  'bank_transfer',
  'deposit',
  'Khách chuyển khoản đặt cọc trước khi thay bộ má phanh và dầu động cơ'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Đồng bộ paid_amount & payment_status trên HS-202612-001 nếu chưa có thanh toán nào ghi nhận
UPDATE public.repair_orders
SET
  paid_amount = 1500000,
  payment_status = CASE
    WHEN total_amount > 0 AND 1500000 >= total_amount THEN 'paid'
    ELSE 'partial'
  END
WHERE id = '66666666-6666-4666-8666-666666666601'
  AND paid_amount = 0;

-- 3. Giao dịch Quỹ Thu - Chi mẫu (4 giao dịch: 1 thu từ thanh toán hồ sơ, 1 thu khác, 2 chi xưởng)
INSERT INTO public.cashflow_transactions (
  id,
  code,
  tx_type,
  category,
  transaction_date,
  amount,
  payment_method,
  description,
  repair_order_id,
  payment_id,
  notes
)
VALUES
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd1',
    'PT-202612-001',
    'income',
    'Thu thanh toán sửa chữa',
    '2026-12-17T09:10:00+07:00',
    1500000,
    'bank_transfer',
    'Thu đặt cọc hồ sơ HS-202612-001 (30G-456.78) - Nguyễn Văn Hùng',
    '66666666-6666-4666-8666-666666666601',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
    'Tự động ghi nhận từ phiếu thanh toán TT-202612-001'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd2',
    'PT-202612-002',
    'income',
    'Thu khác',
    '2026-12-17T10:20:00+07:00',
    450000,
    'cash',
    'Thu phí rửa xe & vệ sinh khoang máy khách vãng lai',
    NULL,
    NULL,
    'Thu tiền mặt tại quầy'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd3',
    'PC-202612-001',
    'expense',
    'Chi mua phụ tùng & vật tư',
    '2026-12-17T09:35:00+07:00',
    1150000,
    'bank_transfer',
    'Chi mua bộ má phanh gốm và dầu phanh DOT 4 phục vụ sửa chữa',
    '66666666-6666-4666-8666-666666666601',
    NULL,
    'Thanh toán nhà cung cấp phụ tùng Tân Phát'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd4',
    'PC-202612-002',
    'expense',
    'Chi vận hành & dụng cụ',
    '2026-12-17T11:15:00+07:00',
    320000,
    'cash',
    'Chi mua dung dịch vệ sinh phanh, giẻ lau và vật tư tiêu hao xưởng',
    NULL,
    NULL,
    'Chi tiền mặt quỹ xưởng'
  )
ON CONFLICT (id) DO NOTHING;
