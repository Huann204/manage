-- Dữ liệu mẫu Giai đoạn 3A: Kỹ thuật viên, Lệnh sửa chữa & Kiểm tra chất lượng (QC)
-- Phục vụ kiểm thử phân công KTV, QC làm lại (rework) và đồng bộ hạng mục phát sinh đã duyệt

-- 1. Danh sách Kỹ thuật viên mẫu (4 KTV)
INSERT INTO public.technicians (id, code, full_name, specialty, phone, is_active)
VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'KTV-01',
    'Trần Quốc Bảo',
    'Động cơ & Bảo dưỡng nhanh',
    '0903111222',
    TRUE
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
    'KTV-02',
    'Lê Văn Hải',
    'Phanh, Gầm & Thước lái',
    '0903222333',
    TRUE
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
    'KTV-03',
    'Nguyễn Minh Tuấn',
    'Điện, Ắc quy & Điều hòa',
    '0903333444',
    TRUE
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04',
    'KTV-04',
    'Phạm Đức Anh',
    'Chẩn đoán & Sửa chữa tổng hợp',
    '0903444555',
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Gán mã Lệnh sửa chữa cho hồ sơ HS-202612-001 nếu chưa có
UPDATE public.repair_orders
SET
  work_order_code = COALESCE(work_order_code, 'LSC-202612-001'),
  work_order_created_at = COALESCE(work_order_created_at, '2026-12-17T09:15:00+07:00'::timestamptz),
  status = CASE
    WHEN status IN ('received', 'inspecting', 'quoted') THEN 'repairing'
    ELSE status
  END
WHERE id = '66666666-6666-4666-8666-666666666601'
  AND work_order_code IS NULL;

-- 3. Seed 5 hạng mục lệnh sửa chữa từ 5 hạng mục đã duyệt của BG-202612-001
-- Chừa lại hạng mục phát sinh 9999...-07 (Dầu phanh DOT 4 ở BG-202612-002) để minh họa tính năng Đồng bộ phát sinh
INSERT INTO public.work_order_tasks (
  id,
  repair_order_id,
  quotation_item_id,
  task_code,
  task_name,
  item_type,
  unit,
  quantity,
  technician_id,
  task_status,
  qc_status,
  qc_note,
  qc_checked_at,
  rework_count,
  work_notes,
  started_at,
  completed_at
)
VALUES
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01',
    '66666666-6666-4666-8666-666666666601',
    '99999999-9999-4999-8999-999999999901',
    'DV-001',
    'Bảo dưỡng định kỳ cấp 5.000 km',
    'service',
    'Gói',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Đã kiểm tra áp suất lốp, nước làm mát và reset nhắc bảo dưỡng',
    '2026-12-17T10:30:00+07:00',
    0,
    'Hoàn thành đúng quy trình 5.000 km',
    '2026-12-17T09:20:00+07:00',
    '2026-12-17T10:15:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02',
    '66666666-6666-4666-8666-666666666601',
    '99999999-9999-4999-8999-999999999902',
    'PT-001',
    'Dầu động cơ tổng hợp toàn phần 5W-30',
    'part',
    'Lít',
    4,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Thăm dầu đạt chuẩn mức F, không rò rỉ đáy các-te',
    '2026-12-17T10:32:00+07:00',
    0,
    'Đã thay đủ 4 lít dầu 5W-30',
    '2026-12-17T09:25:00+07:00',
    '2026-12-17T10:00:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03',
    '66666666-6666-4666-8666-666666666601',
    '99999999-9999-4999-8999-999999999903',
    'PT-004',
    'Lọc dầu động cơ chính hãng (Toyota/Honda/Hyundai)',
    'part',
    'Cái',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Siết đúng lực, không thấm dầu quanh gioăng lọc',
    '2026-12-17T10:33:00+07:00',
    0,
    'Đã thay lọc mới',
    '2026-12-17T09:25:00+07:00',
    '2026-12-17T09:50:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04',
    '66666666-6666-4666-8666-666666666601',
    '99999999-9999-4999-8999-999999999904',
    'DV-003',
    'Công kiểm tra & thay thế má phanh (1 cầu)',
    'service',
    'Lần',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
    'rework',
    'failed',
    'Phanh trước còn hơi rít khi rà chậm, cần vệ sinh và bôi mỡ lại chốt trượt cùm phanh',
    '2026-12-17T11:05:00+07:00',
    1,
    'Đang tháo lại ắc phanh để vệ sinh theo yêu cầu QC',
    '2026-12-17T09:30:00+07:00',
    '2026-12-17T10:50:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb05',
    '66666666-6666-4666-8666-666666666601',
    '99999999-9999-4999-8999-999999999905',
    'PT-007',
    'Bộ má phanh trước gốm (Ceramic)',
    'part',
    'Bộ',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
    'in_progress',
    'pending',
    NULL,
    NULL,
    0,
    'Đã lắp má mới, đang căn chỉnh lại khe hở theo mục DV-003',
    '2026-12-17T09:30:00+07:00',
    NULL
  )
ON CONFLICT (id) DO NOTHING;
