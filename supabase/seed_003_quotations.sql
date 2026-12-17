-- Dữ liệu mẫu Giai đoạn 2B: Báo giá chính, Báo giá bổ sung & Duyệt từng hạng mục
-- Phục vụ các kịch bản kiểm thử mục 5.5 (Từ chối 1 phần + Phát sinh bổ sung + Chờ duyệt)

-- 1. Các đợt báo giá mẫu (3 báo giá)
-- BG-202612-001 (HS-202612-001, Chính): 6 dòng, tổng 3.190.000, duyệt 5 dòng = 2.910.000 (từ chối lọc gió ĐH 280.000)
-- BG-202612-002 (HS-202612-001, Bổ sung #2): 2 dòng, tổng 570.000, duyệt 1 dòng = 180.000 (gạt mưa 390.000 chờ duyệt)
-- BG-202612-003 (HS-202612-003, Chính): 3 dòng, tổng 2.120.000, đang chờ khách duyệt (0 đồng duyệt)
INSERT INTO public.quotations (id, code, repair_order_id, version_number, is_supplementary, title, status, total_quoted, total_approved, notes)
VALUES
  (
    '88888888-8888-4888-8888-888888888801',
    'BG-202612-001',
    '66666666-6666-4666-8666-666666666601',
    1,
    FALSE,
    'Báo giá bảo dưỡng 45.000 km & xử lý phanh trước',
    'finalized',
    3190000,
    2910000,
    'Khách duyệt 5/6 hạng mục tại quầy cố vấn dịch vụ'
  ),
  (
    '88888888-8888-4888-8888-888888888802',
    'BG-202612-002',
    '66666666-6666-4666-8666-666666666601',
    2,
    TRUE,
    'Báo giá bổ sung lần 2 (Phát sinh khi tháo cụm phanh)',
    'sent',
    570000,
    180000,
    'Phát hiện dầu phanh bị sẫm màu cần xả thay mới; đề xuất thêm cặp gạt mưa'
  ),
  (
    '88888888-8888-4888-8888-888888888803',
    'BG-202612-003',
    '66666666-6666-4666-8666-666666666603',
    1,
    FALSE,
    'Báo giá kiểm tra & thay ắc quy xe Ford Everest',
    'sent',
    2120000,
    0,
    'Đã gửi báo giá qua Zalo cho bộ phận hành chính công ty'
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Chi tiết báo giá (11 hạng mục)
INSERT INTO public.quotation_items (
  id, quotation_id, item_type, service_id, part_id, item_code, item_name, unit, quantity, unit_price, line_total, approval_status, approval_note, approved_at
)
VALUES
  -- BG-202612-001 (6 hạng mục)
  (
    '99999999-9999-4999-8999-999999999901',
    '88888888-8888-4888-8888-888888888801',
    'service',
    '33333333-3333-4333-8333-333333333301',
    NULL,
    'DV-001',
    'Bảo dưỡng định kỳ cấp 5.000 km',
    'Gói',
    1,
    250000,
    250000,
    'approved',
    'Khách đồng ý làm theo định kỳ',
    '2026-12-17T09:00:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999902',
    '88888888-8888-4888-8888-888888888801',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444401',
    'PT-001',
    'Dầu động cơ tổng hợp toàn phần 5W-30',
    'Lít',
    4,
    240000,
    960000,
    'approved',
    NULL,
    '2026-12-17T09:00:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999903',
    '88888888-8888-4888-8888-888888888801',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444404',
    'PT-004',
    'Lọc dầu động cơ chính hãng (Toyota/Honda/Hyundai)',
    'Cái',
    1,
    160000,
    160000,
    'approved',
    NULL,
    '2026-12-17T09:00:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999904',
    '88888888-8888-4888-8888-888888888801',
    'service',
    '33333333-3333-4333-8333-333333333303',
    NULL,
    'DV-003',
    'Công kiểm tra & thay thế má phanh (1 cầu)',
    'Lần',
    1,
    350000,
    350000,
    'approved',
    NULL,
    '2026-12-17T09:00:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999905',
    '88888888-8888-4888-8888-888888888801',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444407',
    'PT-007',
    'Bộ má phanh trước gốm (Ceramic)',
    'Bộ',
    1,
    1190000,
    1190000,
    'approved',
    'Điều chỉnh đơn giá theo mã Vios G đời 2021',
    '2026-12-17T09:00:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999906',
    '88888888-8888-4888-8888-888888888801',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444406',
    'PT-006',
    'Lọc gió điều hòa than hoạt tính',
    'Cái',
    1,
    280000,
    280000,
    'rejected',
    'Khách hẹn kỳ 50.000 km mới thay',
    '2026-12-17T09:01:00+07:00'
  ),

  -- BG-202612-002 (Bổ sung phát sinh: 2 hạng mục)
  (
    '99999999-9999-4999-8999-999999999907',
    '88888888-8888-4888-8888-888888888802',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444403',
    'PT-003',
    'Dầu phanh DOT 4 cao cấp',
    'Chai',
    1,
    180000,
    180000,
    'approved',
    'Khách đồng ý xả dầu phanh mới qua điện thoại',
    '2026-12-17T09:30:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999908',
    '88888888-8888-4888-8888-888888888802',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444411',
    'PT-011',
    'Cặp gạt mưa silicon cao cấp',
    'Cặp',
    1,
    390000,
    390000,
    'pending',
    'Đang chờ khách phản hồi',
    NULL
  ),

  -- BG-202612-003 (HS-202612-003: 3 hạng mục chờ duyệt)
  (
    '99999999-9999-4999-8999-999999999909',
    '88888888-8888-4888-8888-888888888803',
    'service',
    '33333333-3333-4333-8333-333333333307',
    NULL,
    'DV-007',
    'Công thay ắc quy & kiểm tra hệ thống sạc',
    'Lần',
    1,
    150000,
    150000,
    'pending',
    NULL,
    NULL
  ),
  (
    '99999999-9999-4999-8999-999999999910',
    '88888888-8888-4888-8888-888888888803',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444409',
    'PT-009',
    'Ắc quy khô 12V - 60Ah (Varta/GS)',
    'Bình',
    1,
    1750000,
    1750000,
    'pending',
    NULL,
    NULL
  ),
  (
    '99999999-9999-4999-8999-999999999911',
    '88888888-8888-4888-8888-888888888803',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444402',
    'PT-002',
    'Nước làm mát động cơ pha sẵn (Xanh/Đỏ)',
    'Bình',
    1,
    220000,
    220000,
    'pending',
    NULL,
    NULL
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Cập nhật tổng tiền đã duyệt & trạng thái cho 2 hồ sơ đã có báo giá
UPDATE public.repair_orders
SET status = 'quoted',
    total_amount = 3090000
WHERE id = '66666666-6666-4666-8666-666666666601'
  AND status IN ('received', 'inspecting', 'quoted');

UPDATE public.repair_orders
SET status = 'quoted',
    total_amount = 0
WHERE id = '66666666-6666-4666-8666-666666666603'
  AND status IN ('received', 'inspecting', 'quoted');
