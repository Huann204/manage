-- Dữ liệu mẫu bổ sung toàn diện (Stage 1 -> Stage 4):
-- Phủ đầy đủ mọi trạng thái hồ sơ, bảng dữ liệu, tab công nợ / thu chi và kịch bản kiểm thử.
-- Idempotent: dùng UUID cố định và ON CONFLICT (id) DO NOTHING.

-- 1. Khách hàng bổ sung (+2 -> 8 khách)
INSERT INTO public.customers (id, code, full_name, phone, email, address, notes)
VALUES
  (
    '11111111-1111-4111-8111-111111111107',
    'KH-0007',
    'Đỗ Quang Minh',
    '0915667788',
    'minh.do@gmail.com',
    '36 Trần Thái Tông, Cầu Giấy, Hà Nội',
    'Khách đặt lịch định kỳ cuối tuần'
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    'KH-0008',
    'Công ty TNHH Vận tải Hoàng Gia',
    '0908998877',
    'ketoan@vantaihoanggia.vn',
    '150 Khuất Duy Tiến, Thanh Xuân, Hà Nội',
    'Khách hàng doanh nghiệp, thanh toán chuyển khoản hoặc thẻ'
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Phương tiện bổ sung (+2 -> 10 xe)
INSERT INTO public.vehicles (
  id, customer_id, license_plate, license_plate_norm, brand, model, year, color, vin, last_odometer_km, notes
)
VALUES
  (
    '22222222-2222-4222-8222-222222222209',
    '11111111-1111-4111-8111-111111111107',
    '30K-678.90',
    '30K67890',
    'Kia',
    'Carnival Signature',
    2023,
    'Xanh đậm',
    'KNA2C81ABPA067890',
    28400,
    'Xe gia đình đi đường dài'
  ),
  (
    '22222222-2222-4222-8222-222222222210',
    '11111111-1111-4111-8111-111111111108',
    '29H-512.34',
    '29H51234',
    'Toyota',
    'Innova Cross HEV',
    2024,
    'Bạc ánh kim',
    'MHFBA3FS8R1051234',
    35600,
    'Xe đưa đón chuyên gia của công ty'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Danh mục Dịch vụ bổ sung (+2 -> 10 dịch vụ)
INSERT INTO public.service_catalog (id, service_code, name, category, description, standard_price, is_active)
VALUES
  (
    '33333333-3333-4333-8333-333333333309',
    'DV-009',
    'Thay dầu hộp số tự động tuần hoàn',
    'Động cơ - Hộp số',
    'Kết nối máy thay dầu hộp số tuần hoàn, xả sạch dầu cũ và căn mức dầu theo nhiệt độ chuẩn.',
    850000,
    TRUE
  ),
  (
    '33333333-3333-4333-8333-333333333310',
    'DV-010',
    'Cân bằng động & đảo 4 lốp xe',
    'Phanh - Gầm',
    'Tháo 4 bánh, bấm chì cân bằng động trên máy chuyên dụng và đảo vị trí lốp theo tiêu chuẩn.',
    400000,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Danh mục Phụ tùng bổ sung (+2 -> 14 phụ tùng)
INSERT INTO public.part_catalog (id, part_code, name, category, unit, reference_price, is_active, notes)
VALUES
  (
    '44444444-4444-4444-8444-444444444413',
    'PT-013',
    'Dầu hộp số tự động ATF WS',
    'Dầu nhớt & Hóa chất',
    'Lít',
    310000,
    TRUE,
    'Dùng cho hộp số tự động Toyota/Lexus/Kia'
  ),
  (
    '44444444-4444-4444-8444-444444444414',
    'PT-014',
    'Dây curoa tổng động cơ',
    'Động cơ - Đánh lửa',
    'Cái',
    620000,
    TRUE,
    'Khuyến nghị kiểm tra mỗi 40.000 km'
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Kỹ thuật viên bổ sung (+1 -> 5 KTV)
INSERT INTO public.technicians (id, code, full_name, specialty, phone, is_active)
VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05',
    'KTV-05',
    'Hoàng Văn Sơn',
    'Điện & Điều hòa',
    '0903555666',
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Tài khoản người dùng bổ sung (+1 -> 5 tài khoản, mật khẩu mặc định: 123456)
INSERT INTO public.app_users (id, username, full_name, role, password_hash, phone, is_active)
VALUES
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee5',
    'ktv2',
    'Trần Quốc Bảo',
    'technician',
    'scrypt$autocaredms2026seed$d78f27a190c395cf7ecb8de2e98b17feeb983e49c39713fd7d566e55e99b737f22693174493664435369899de40d64f8f810a8632f2528ec04bf0152d401e323',
    '0903111222',
    FALSE
  )
ON CONFLICT (id) DO NOTHING;

-- 7. Lịch hẹn bổ sung (+3 -> 7 lịch hẹn)
INSERT INTO public.appointments (id, code, customer_id, vehicle_id, scheduled_at, service_request, status, notes)
VALUES
  (
    '55555555-5555-4555-8555-555555555505',
    'LH-202612-005',
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222203',
    '2026-12-17T08:00:00+07:00',
    'Vệ sinh dàn lạnh điều hòa nội soi & thay lọc gió điều hòa',
    'checked_in',
    'Đã tiếp nhận thành hồ sơ HS-202612-005'
  ),
  (
    '55555555-5555-4555-8555-555555555506',
    'LH-202612-006',
    '11111111-1111-4111-8111-111111111107',
    '22222222-2222-4222-8222-222222222209',
    '2026-12-18T10:30:00+07:00',
    'Kiểm tra hệ thống phanh & cân bằng động 4 bánh trước chuyến đi xa',
    'confirmed',
    'Đã xác nhận khung giờ với anh Minh'
  ),
  (
    '55555555-5555-4555-8555-555555555507',
    'LH-202612-007',
    '11111111-1111-4111-8111-111111111108',
    '22222222-2222-4222-8222-222222222210',
    '2026-12-19T09:00:00+07:00',
    'Kiểm tra bảo dưỡng định kỳ định mức 40.000 km cho xe công ty',
    'pending',
    'Đặt lịch qua hotline lễ tân'
  )
ON CONFLICT (id) DO NOTHING;

-- 8. Hồ sơ lượt xe bổ sung (+5 -> 8 hồ sơ, phủ toàn bộ trạng thái quy trình)
INSERT INTO public.repair_orders (
  id, code, appointment_id, customer_id, vehicle_id, received_at, odometer_km,
  fuel_level, customer_request, initial_condition, status, payment_status,
  total_amount, paid_amount, work_order_code, work_order_created_at,
  delivered_at, handover_receiver_name, handover_odometer_km, handover_notes, notes
)
VALUES
  (
    '66666666-6666-4666-8666-666666666604',
    'HS-202612-004',
    NULL,
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    '2026-12-17T11:00:00+07:00',
    68620,
    '3/4',
    'Xe hơi rung vô-lăng ở dải tốc độ 80 km/h và cần kiểm tra góc đặt bánh xe',
    'Thân vỏ sạch sẽ, không móp méo. Lốp trước mòn không đều mép ngoài.',
    'inspecting',
    'unpaid',
    0,
    0,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    'Đã kiểm tra xong, sẵn sàng lập báo giá mới'
  ),
  (
    '66666666-6666-4666-8666-666666666605',
    'HS-202612-005',
    '55555555-5555-4555-8555-555555555505',
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222203',
    '2026-12-17T08:05:00+07:00',
    31850,
    '1/2',
    'Điều hòa có mùi ẩm nhẹ khi mới bật quạt và lạnh chậm vào buổi trưa',
    'Nội thất giữ gìn tốt, giàn lạnh có mùi ẩm nhẹ, lọc gió cũ bẩn.',
    'qc_pending',
    'unpaid',
    930000,
    0,
    'LSC-202612-002',
    '2026-12-17T08:40:00+07:00',
    NULL,
    NULL,
    NULL,
    NULL,
    'KTV đã hoàn tất các hạng mục, đang chờ kiểm tra chất lượng (QC)'
  ),
  (
    '66666666-6666-4666-8666-666666666606',
    'HS-202612-006',
    NULL,
    '11111111-1111-4111-8111-111111111107',
    '22222222-2222-4222-8222-222222222209',
    '2026-12-16T14:00:00+07:00',
    28450,
    'F',
    'Bảo dưỡng cấp 5.000 km, thay lọc gió động cơ và cân bằng động 4 bánh',
    'Xe nguyên bản, đủ đồ nghề theo xe.',
    'ready_for_delivery',
    'partial',
    2010000,
    1000000,
    'LSC-202612-003',
    '2026-12-16T14:30:00+07:00',
    NULL,
    NULL,
    NULL,
    NULL,
    'Đã QC đạt toàn bộ hạng mục, sẵn sàng bàn giao và thu nốt phần còn lại'
  ),
  (
    '66666666-6666-4666-8666-666666666607',
    'HS-202612-007',
    NULL,
    '11111111-1111-4111-8111-111111111108',
    '22222222-2222-4222-8222-222222222210',
    '2026-12-15T09:00:00+07:00',
    35600,
    '3/4',
    'Thay dầu hộp số tuần hoàn, kiểm tra OBD-II và bảo dưỡng nhanh định kỳ',
    'Xe vận hành ổn định, cần xuất phiếu thanh toán chi tiết cho kế toán.',
    'delivered',
    'paid',
    2640000,
    2640000,
    'LSC-202612-004',
    '2026-12-15T09:45:00+07:00',
    '2026-12-15T16:30:00+07:00',
    'Anh Hùng (Tài xế Công ty Hoàng Gia)',
    35605,
    'Đã chạy thử nghiệm thu và bàn giao đủ chìa khóa, phiếu thanh toán.',
    'Hồ sơ đã hoàn tất quy trình và tất toán đủ công nợ'
  ),
  (
    '66666666-6666-4666-8666-666666666608',
    'HS-202612-008',
    NULL,
    '11111111-1111-4111-8111-111111111106',
    '22222222-2222-4222-8222-222222222208',
    '2026-12-16T08:30:00+07:00',
    41820,
    '1/2',
    'Thay dầu định kỳ, đọc lỗi hệ thống và kiểm tra dây curoa',
    'Taplo không báo lỗi, gầm khô ráo.',
    'delivered',
    'partial',
    1510000,
    510000,
    'LSC-202612-005',
    '2026-12-16T09:15:00+07:00',
    '2026-12-16T15:45:00+07:00',
    'Chị Vũ Thị Thu Hà',
    41824,
    'Khách nhận xe trước, hẹn chuyển khoản nốt 1.000.000 đ trong tuần.',
    'Hồ sơ đã bàn giao còn công nợ 1.000.000 đ để test màn hình Công nợ'
  )
ON CONFLICT (id) DO NOTHING;

-- 9. Kết quả kiểm tra xe bổ sung (+5 -> 10 phát hiện)
INSERT INTO public.inspection_items (
  id, repair_order_id, system_area, finding, severity, recommended_action, suggested_service_id, suggested_part_id
)
VALUES
  (
    '77777777-7777-4777-8777-777777777706',
    '66666666-6666-4666-8666-666666666604',
    'Hệ thống Gầm & Lái',
    'Góc chụm bánh trước lệch nhẹ, lốp trước mòn mép ngoài làm rung nhẹ vô-lăng ở 80 km/h',
    'medium',
    'Cân chỉnh thước lái & góc đặt bánh xe 3D kết hợp cân bằng động 4 bánh',
    '33333333-3333-4333-8333-333333333304',
    NULL
  ),
  (
    '77777777-7777-4777-8777-777777777707',
    '66666666-6666-4666-8666-666666666604',
    'Động cơ & Truyền động',
    'Dây curoa tổng có vết rạn chân chim nhẹ theo thời gian',
    'low',
    'Đề xuất thay dây curoa tổng mới để dự phòng đi đường dài',
    NULL,
    '44444444-4444-4444-8444-444444444414'
  ),
  (
    '77777777-7777-4777-8777-777777777708',
    '66666666-6666-4666-8666-666666666605',
    'Điều hòa & Lọc gió',
    'Dàn lạnh bám bụi ẩm và lọc gió điều hòa đã quá bẩn gây mùi hôi',
    'medium',
    'Nội soi vệ sinh dàn lạnh điều hòa, nạp bổ sung gas và thay lọc gió than hoạt tính',
    '33333333-3333-4333-8333-333333333305',
    '44444444-4444-4444-8444-444444444406'
  ),
  (
    '77777777-7777-4777-8777-777777777709',
    '66666666-6666-4666-8666-666666666606',
    'Động cơ & Bôi trơn',
    'Dầu động cơ đến kỳ thay 5.000 km; lọc gió động cơ bám bụi đường',
    'medium',
    'Bảo dưỡng cấp 5.000 km, thay 6 lít dầu 5W-30 và lọc gió động cơ mới',
    '33333333-3333-4333-8333-333333333301',
    '44444444-4444-4444-8444-444444444405'
  ),
  (
    '77777777-7777-4777-8777-777777777710',
    '66666666-6666-4666-8666-666666666606',
    'Lốp & Bánh xe',
    'Độ mòn 2 bánh trước nhiều hơn 2 bánh sau khoảng 1.5mm',
    'low',
    'Đảo 4 lốp chéo và cân bằng động lại từng bánh xe',
    '33333333-3333-4333-8333-333333333310',
    NULL
  )
ON CONFLICT (id) DO NOTHING;

-- 10. Báo giá bổ sung (+4 -> 7 báo giá)
INSERT INTO public.quotations (id, code, repair_order_id, version_number, is_supplementary, title, status, total_quoted, total_approved, notes)
VALUES
  (
    '88888888-8888-4888-8888-888888888804',
    'BG-202612-004',
    '66666666-6666-4666-8666-666666666605',
    1,
    FALSE,
    'Báo giá vệ sinh dàn lạnh & thay lọc gió điều hòa CX-5',
    'finalized',
    930000,
    930000,
    'Khách đồng ý làm toàn bộ hạng mục'
  ),
  (
    '88888888-8888-4888-8888-888888888805',
    'BG-202612-005',
    '66666666-6666-4666-8666-666666666606',
    1,
    FALSE,
    'Báo giá bảo dưỡng & cân bằng động 4 bánh Kia Carnival',
    'finalized',
    2010000,
    2010000,
    'Đã duyệt 3/3 hạng mục'
  ),
  (
    '88888888-8888-4888-8888-888888888806',
    'BG-202612-006',
    '66666666-6666-4666-8666-666666666607',
    1,
    FALSE,
    'Báo giá thay dầu hộp số tuần hoàn & bảo dưỡng Innova Cross',
    'finalized',
    2640000,
    2640000,
    'Phòng hành chính công ty Hoàng Gia đã duyệt đủ'
  ),
  (
    '88888888-8888-4888-8888-888888888807',
    'BG-202612-007',
    '66666666-6666-4666-8666-666666666608',
    1,
    FALSE,
    'Báo giá bảo dưỡng định kỳ & kiểm tra OBD-II Xpander Cross',
    'finalized',
    1900000,
    1510000,
    'Khách duyệt 3/4 hạng mục, từ chối thay cặp gạt mưa'
  )
ON CONFLICT (id) DO NOTHING;

-- 11. Chi tiết báo giá bổ sung (+13 -> 24 hạng mục)
INSERT INTO public.quotation_items (
  id, quotation_id, item_type, service_id, part_id, item_code, item_name, unit, quantity, unit_price, line_total, approval_status, approval_note, approved_at
)
VALUES
  -- BG-202612-004 (HS-005): 2 hạng mục = 930.000
  (
    '99999999-9999-4999-8999-999999999912',
    '88888888-8888-4888-8888-888888888804',
    'service',
    '33333333-3333-4333-8333-333333333305',
    NULL,
    'DV-005',
    'Vệ sinh dàn lạnh điều hòa nội soi & nạp gas',
    'Lần',
    1,
    650000,
    650000,
    'approved',
    'Khách đồng ý làm ngay',
    '2026-12-17T08:30:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999913',
    '88888888-8888-4888-8888-888888888804',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444406',
    'PT-006',
    'Lọc gió điều hòa than hoạt tính',
    'Cái',
    1,
    280000,
    280000,
    'approved',
    NULL,
    '2026-12-17T08:30:00+07:00'
  ),

  -- BG-202612-005 (HS-006): 3 hạng mục = 2.010.000
  (
    '99999999-9999-4999-8999-999999999914',
    '88888888-8888-4888-8888-888888888805',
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
    NULL,
    '2026-12-16T14:20:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999915',
    '88888888-8888-4888-8888-888888888805',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444401',
    'PT-001',
    'Dầu động cơ tổng hợp toàn phần 5W-30',
    'Lít',
    6,
    240000,
    1440000,
    'approved',
    'Định mức 6 lít cho động cơ Carnival',
    '2026-12-16T14:20:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999916',
    '88888888-8888-4888-8888-888888888805',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444405',
    'PT-005',
    'Lọc gió động cơ',
    'Cái',
    1,
    320000,
    320000,
    'approved',
    NULL,
    '2026-12-16T14:20:00+07:00'
  ),

  -- BG-202612-006 (HS-007): 4 hạng mục = 2.640.000
  (
    '99999999-9999-4999-8999-999999999917',
    '88888888-8888-4888-8888-888888888806',
    'service',
    '33333333-3333-4333-8333-333333333309',
    NULL,
    'DV-009',
    'Thay dầu hộp số tự động tuần hoàn',
    'Lần',
    1,
    850000,
    850000,
    'approved',
    NULL,
    '2026-12-15T09:30:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999918',
    '88888888-8888-4888-8888-888888888806',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444413',
    'PT-013',
    'Dầu hộp số tự động ATF WS',
    'Lít',
    4,
    310000,
    1240000,
    'approved',
    NULL,
    '2026-12-15T09:30:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999919',
    '88888888-8888-4888-8888-888888888806',
    'service',
    '33333333-3333-4333-8333-333333333306',
    NULL,
    'DV-006',
    'Chẩn đoán lỗi động cơ bằng máy đọc OBD-II',
    'Lần',
    1,
    300000,
    300000,
    'approved',
    NULL,
    '2026-12-15T09:30:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999920',
    '88888888-8888-4888-8888-888888888806',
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
    NULL,
    '2026-12-15T09:30:00+07:00'
  ),

  -- BG-202612-007 (HS-008): 4 hạng mục (3 duyệt = 1.510.000, 1 từ chối = 390.000)
  (
    '99999999-9999-4999-8999-999999999921',
    '88888888-8888-4888-8888-888888888807',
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
    NULL,
    '2026-12-16T09:00:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999922',
    '88888888-8888-4888-8888-888888888807',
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
    '2026-12-16T09:00:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999923',
    '88888888-8888-4888-8888-888888888807',
    'service',
    '33333333-3333-4333-8333-333333333306',
    NULL,
    'DV-006',
    'Chẩn đoán lỗi động cơ bằng máy đọc OBD-II',
    'Lần',
    1,
    300000,
    300000,
    'approved',
    NULL,
    '2026-12-16T09:00:00+07:00'
  ),
  (
    '99999999-9999-4999-8999-999999999924',
    '88888888-8888-4888-8888-888888888807',
    'part',
    NULL,
    '44444444-4444-4444-8444-444444444411',
    'PT-011',
    'Cặp gạt mưa silicon cao cấp',
    'Cặp',
    1,
    390000,
    390000,
    'rejected',
    'Khách vừa tự thay gạt mưa tuần trước',
    '2026-12-16T09:02:00+07:00'
  )
ON CONFLICT (id) DO NOTHING;

-- 12. Hạng mục Lệnh sửa chữa bổ sung (+12 -> 17 hạng mục)
INSERT INTO public.work_order_tasks (
  id, repair_order_id, quotation_item_id, task_code, task_name, item_type, unit, quantity,
  technician_id, task_status, qc_status, qc_note, qc_checked_at, rework_count,
  work_notes, started_at, completed_at
)
VALUES
  -- LSC-202612-002 (HS-005): 2 hạng mục đã xong, chờ QC
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb06',
    '66666666-6666-4666-8666-666666666605',
    '99999999-9999-4999-8999-999999999912',
    'DV-005',
    'Vệ sinh dàn lạnh điều hòa nội soi & nạp gas',
    'service',
    'Lần',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05',
    'completed',
    'pending',
    NULL,
    NULL,
    0,
    'Đã vệ sinh dàn lạnh bằng dung dịch chuyên dụng và kiểm tra áp suất gas',
    '2026-12-17T08:45:00+07:00',
    '2026-12-17T10:10:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb07',
    '66666666-6666-4666-8666-666666666605',
    '99999999-9999-4999-8999-999999999913',
    'PT-006',
    'Lọc gió điều hòa than hoạt tính',
    'part',
    'Cái',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05',
    'completed',
    'pending',
    NULL,
    NULL,
    0,
    'Đã lắp lọc gió điều hòa mới',
    '2026-12-17T10:15:00+07:00',
    '2026-12-17T10:25:00+07:00'
  ),

  -- LSC-202612-003 (HS-006): 3 hạng mục QC đạt, sẵn sàng bàn giao
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb08',
    '66666666-6666-4666-8666-666666666606',
    '99999999-9999-4999-8999-999999999914',
    'DV-001',
    'Bảo dưỡng định kỳ cấp 5.000 km',
    'service',
    'Gói',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Đạt toàn bộ hạng mục kiểm tra nhanh 5.000 km',
    '2026-12-16T17:10:00+07:00',
    0,
    'Hoàn tất kiểm tra tổng thể gầm, đèn và áp suất lốp',
    '2026-12-16T14:40:00+07:00',
    '2026-12-16T16:20:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb09',
    '66666666-6666-4666-8666-666666666606',
    '99999999-9999-4999-8999-999999999915',
    'PT-001',
    'Dầu động cơ tổng hợp toàn phần 5W-30',
    'part',
    'Lít',
    6,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Mức dầu chuẩn, không rò rỉ',
    '2026-12-16T17:12:00+07:00',
    0,
    'Thay đủ 6 lít dầu 5W-30',
    '2026-12-16T14:50:00+07:00',
    '2026-12-16T15:30:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb10',
    '66666666-6666-4666-8666-666666666606',
    '99999999-9999-4999-8999-999999999916',
    'PT-005',
    'Lọc gió động cơ',
    'part',
    'Cái',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Lắp kín hộp lọc gió',
    '2026-12-16T17:14:00+07:00',
    0,
    'Vệ sinh hộp lọc gió và lắp lọc mới',
    '2026-12-16T15:35:00+07:00',
    '2026-12-16T15:50:00+07:00'
  ),

  -- LSC-202612-004 (HS-007): 4 hạng mục QC đạt, đã bàn giao
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb11',
    '66666666-6666-4666-8666-666666666607',
    '99999999-9999-4999-8999-999999999917',
    'DV-009',
    'Thay dầu hộp số tự động tuần hoàn',
    'service',
    'Lần',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04',
    'completed',
    'passed',
    'Chạy thử sang số mượt, nhiệt độ dầu hộp số đạt chuẩn',
    '2026-12-15T15:20:00+07:00',
    0,
    'Đã chạy máy thay dầu tuần hoàn đủ quy trình',
    '2026-12-15T10:00:00+07:00',
    '2026-12-15T13:30:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb12',
    '66666666-6666-4666-8666-666666666607',
    '99999999-9999-4999-8999-999999999918',
    'PT-013',
    'Dầu hộp số tự động ATF WS',
    'part',
    'Lít',
    4,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04',
    'completed',
    'passed',
    'Kiểm tra mức dầu đạt chuẩn, không thấm đáy các-te hộp số',
    '2026-12-15T15:22:00+07:00',
    0,
    'Nạp đủ 4 lít dầu ATF WS',
    '2026-12-15T10:10:00+07:00',
    '2026-12-15T13:20:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb13',
    '66666666-6666-4666-8666-666666666607',
    '99999999-9999-4999-8999-999999999919',
    'DV-006',
    'Chẩn đoán lỗi động cơ bằng máy đọc OBD-II',
    'service',
    'Lần',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
    'completed',
    'passed',
    'Không còn mã lỗi lưu trong ECU và hệ thống Hybrid',
    '2026-12-15T15:25:00+07:00',
    0,
    'Quét toàn bộ hệ thống bằng máy chẩn đoán chuyên hãng',
    '2026-12-15T13:40:00+07:00',
    '2026-12-15T14:20:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb14',
    '66666666-6666-4666-8666-666666666607',
    '99999999-9999-4999-8999-999999999920',
    'DV-001',
    'Bảo dưỡng định kỳ cấp 5.000 km',
    'service',
    'Gói',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Đạt toàn bộ hạng mục kiểm tra bảo dưỡng nhanh',
    '2026-12-15T15:28:00+07:00',
    0,
    'Đã hoàn thành bảo dưỡng nhanh',
    '2026-12-15T14:00:00+07:00',
    '2026-12-15T15:00:00+07:00'
  ),

  -- LSC-202612-005 (HS-008): 3 hạng mục QC đạt, đã bàn giao (còn nợ 1.000.000)
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb15',
    '66666666-6666-4666-8666-666666666608',
    '99999999-9999-4999-8999-999999999921',
    'DV-001',
    'Bảo dưỡng định kỳ cấp 5.000 km',
    'service',
    'Gói',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Đạt tiêu chuẩn vận hành sau bảo dưỡng',
    '2026-12-16T14:50:00+07:00',
    0,
    'Hoàn tất kiểm tra gầm, nước làm mát, ắc quy',
    '2026-12-16T09:30:00+07:00',
    '2026-12-16T11:00:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb16',
    '66666666-6666-4666-8666-666666666608',
    '99999999-9999-4999-8999-999999999922',
    'PT-001',
    'Dầu động cơ tổng hợp toàn phần 5W-30',
    'part',
    'Lít',
    4,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    'completed',
    'passed',
    'Thăm dầu đúng vạch F',
    '2026-12-16T14:52:00+07:00',
    0,
    'Thay 4 lít dầu động cơ mới',
    '2026-12-16T09:35:00+07:00',
    '2026-12-16T10:15:00+07:00'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb17',
    '66666666-6666-4666-8666-666666666608',
    '99999999-9999-4999-8999-999999999923',
    'DV-006',
    'Chẩn đoán lỗi động cơ bằng máy đọc OBD-II',
    'service',
    'Lần',
    1,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04',
    'completed',
    'passed',
    'Không có lỗi ECU, thông số cảm biến chuẩn',
    '2026-12-16T14:55:00+07:00',
    0,
    'Đã kiểm tra OBD-II và reset nhắc bảo dưỡng',
    '2026-12-16T11:10:00+07:00',
    '2026-12-16T11:50:00+07:00'
  )
ON CONFLICT (id) DO NOTHING;

-- 13. Thanh toán bổ sung (+4 -> 5 phiếu thanh toán)
INSERT INTO public.payments (
  id, code, repair_order_id, customer_id, payment_date, amount, payment_method, payment_kind, notes
)
VALUES
  (
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
    'TT-202612-002',
    '66666666-6666-4666-8666-666666666606',
    '11111111-1111-4111-8111-111111111107',
    '2026-12-16T14:25:00+07:00',
    1000000,
    'bank_transfer',
    'deposit',
    'Khách chuyển khoản đặt cọc khi duyệt báo giá BG-202612-005'
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc3',
    'TT-202612-003',
    '66666666-6666-4666-8666-666666666607',
    '11111111-1111-4111-8111-111111111108',
    '2026-12-15T09:40:00+07:00',
    1000000,
    'bank_transfer',
    'deposit',
    'Công ty Hoàng Gia chuyển khoản tạm ứng đợt 1'
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc4',
    'TT-202612-004',
    '66666666-6666-4666-8666-666666666607',
    '11111111-1111-4111-8111-111111111108',
    '2026-12-15T16:25:00+07:00',
    1640000,
    'card',
    'final',
    'Quẹt thẻ thanh toán phần còn lại khi bàn giao xe Innova Cross'
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc5',
    'TT-202612-005',
    '66666666-6666-4666-8666-666666666608',
    '11111111-1111-4111-8111-111111111106',
    '2026-12-16T15:40:00+07:00',
    510000,
    'cash',
    'partial',
    'Khách trả trước tiền mặt một phần khi nhận xe, còn nợ 1.000.000 đ'
  )
ON CONFLICT (id) DO NOTHING;

-- 14. Sổ quỹ Thu - Chi bổ sung (+6 -> 10 giao dịch)
INSERT INTO public.cashflow_transactions (
  id, code, tx_type, category, transaction_date, amount, payment_method, description, repair_order_id, payment_id, notes
)
VALUES
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd5',
    'PT-202612-003',
    'income',
    'Thu thanh toán sửa chữa',
    '2026-12-16T14:25:00+07:00',
    1000000,
    'bank_transfer',
    'Thu đặt cọc hồ sơ HS-202612-006 (30K-678.90) - Đỗ Quang Minh',
    '66666666-6666-4666-8666-666666666606',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
    'Tự động ghi nhận từ phiếu thanh toán TT-202612-002'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd6',
    'PT-202612-004',
    'income',
    'Thu thanh toán sửa chữa',
    '2026-12-15T09:40:00+07:00',
    1000000,
    'bank_transfer',
    'Thu tạm ứng hồ sơ HS-202612-007 (29H-512.34) - Công ty Vận tải Hoàng Gia',
    '66666666-6666-4666-8666-666666666607',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc3',
    'Tự động ghi nhận từ phiếu thanh toán TT-202612-003'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd7',
    'PT-202612-005',
    'income',
    'Thu thanh toán sửa chữa',
    '2026-12-15T16:25:00+07:00',
    1640000,
    'card',
    'Thu tất toán hồ sơ HS-202612-007 (29H-512.34) - Công ty Vận tải Hoàng Gia',
    '66666666-6666-4666-8666-666666666607',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc4',
    'Tự động ghi nhận từ phiếu thanh toán TT-202612-004'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd8',
    'PT-202612-006',
    'income',
    'Thu thanh toán sửa chữa',
    '2026-12-16T15:40:00+07:00',
    510000,
    'cash',
    'Thu trả một phần hồ sơ HS-202612-008 (29D-310.99) - Vũ Thị Thu Hà',
    '66666666-6666-4666-8666-666666666608',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc5',
    'Tự động ghi nhận từ phiếu thanh toán TT-202612-005'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd9',
    'PC-202612-003',
    'expense',
    'Chi mua phụ tùng & vật tư',
    '2026-12-15T11:00:00+07:00',
    1850000,
    'bank_transfer',
    'Chi nhập dầu hộp số ATF WS và lọc gió động cơ phục vụ sửa chữa',
    '66666666-6666-4666-8666-666666666607',
    NULL,
    'Thanh toán chuyển khoản nhà cung cấp phụ tùng Minh Quang'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddddd10',
    'PC-202612-004',
    'expense',
    'Chi mặt bằng & điện nước',
    '2026-12-16T17:00:00+07:00',
    2400000,
    'bank_transfer',
    'Thanh toán hóa đơn điện nước xưởng sửa chữa kỳ tháng 12/2026',
    NULL,
    NULL,
    'Chi cố định vận hành xưởng'
  )
ON CONFLICT (id) DO NOTHING;
