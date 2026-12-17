-- Dữ liệu mẫu Giai đoạn 2A: Lịch hẹn, Tiếp nhận xe & Kiểm tra tình trạng xe
-- Đồng bộ với src/lib/seed/foundation-seed.ts

-- 1. Lịch hẹn mẫu (4 lịch hẹn)
INSERT INTO public.appointments (id, code, customer_id, vehicle_id, scheduled_at, service_request, status, notes)
VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    'LH-202612-001',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '2026-12-17T08:30:00+07:00',
    'Bảo dưỡng định kỳ 45.000 km và kiểm tra phanh trước có tiếng kêu nhẹ',
    'checked_in',
    'Khách đến đúng giờ, đã mở phiếu tiếp nhận'
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    'LH-202612-002',
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222203',
    '2026-12-17T14:00:00+07:00',
    'Vệ sinh dàn lạnh điều hòa và kiểm tra lọc gió điều hòa',
    'confirmed',
    'Đã gọi điện xác nhận lịch với chị Mai Lan'
  ),
  (
    '55555555-5555-4555-8555-555555555503',
    'LH-202612-003',
    '11111111-1111-4111-8111-111111111106',
    '22222222-2222-4222-8222-222222222207',
    '2026-12-18T09:00:00+07:00',
    'Kiểm tra áp suất lốp, cân chỉnh thước lái trước khi đi cao tốc',
    'pending',
    'Khách đặt lịch qua điện thoại'
  ),
  (
    '55555555-5555-4555-8555-555555555504',
    'LH-202612-004',
    '11111111-1111-4111-8111-111111111104',
    '22222222-2222-4222-8222-222222222205',
    '2026-12-16T15:30:00+07:00',
    'Thay dầu định kỳ và kiểm tra gạt mưa',
    'cancelled',
    'Khách báo bận công tác đột xuất, hẹn đặt lại tuần sau'
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Hồ sơ lượt xe / Phiếu tiếp nhận mẫu (3 hồ sơ)
INSERT INTO public.repair_orders (
  id, code, appointment_id, customer_id, vehicle_id, received_at, odometer_km,
  fuel_level, customer_request, initial_condition, status, payment_status, total_amount, paid_amount, notes
)
VALUES
  (
    '66666666-6666-4666-8666-666666666601',
    'HS-202612-001',
    '55555555-5555-4555-8555-555555555501',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '2026-12-17T08:35:00+07:00',
    45280,
    '3/4',
    'Bảo dưỡng định kỳ 45.000 km và kiểm tra phanh trước kêu rít khi rà phanh',
    'Ngoại quan có vết xước nhẹ cản trước bên phụ, không móp méo. Đủ giấy tờ, lốp dự phòng & kích.',
    'inspecting',
    'unpaid',
    0,
    0,
    'Khách đợi tại phòng chờ để xem báo giá'
  ),
  (
    '66666666-6666-4666-8666-666666666602',
    'HS-202612-002',
    NULL,
    '11111111-1111-4111-8111-111111111105',
    '22222222-2222-4222-8222-222222222206',
    '2026-12-17T09:45:00+07:00',
    54650,
    '1/2',
    'Kiểm tra tiếng kêu lọc cọc gầm trước khi đi qua gờ giảm tốc và đèn báo Check Engine',
    'Thân vỏ nguyên vẹn, đèn Check Engine sáng vàng trên taplo, máy nổ hơi rung nhẹ ở garanti.',
    'received',
    'unpaid',
    0,
    0,
    'Tiếp nhận trực tiếp tại xưởng'
  ),
  (
    '66666666-6666-4666-8666-666666666603',
    'HS-202612-003',
    NULL,
    '11111111-1111-4111-8111-111111111103',
    '22222222-2222-4222-8222-222222222204',
    '2026-12-17T10:15:00+07:00',
    92400,
    '1/4',
    'Đề khó nổ buổi sáng, cần kiểm tra ắc quy và hệ thống sạc trước chuyến công tác',
    'Xe hơi bám bụi, đề khởi động chậm 2–3 giây mới nổ máy.',
    'inspecting',
    'unpaid',
    0,
    0,
    'Xe công ty cần báo giá sớm để trình duyệt'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Kết quả kiểm tra xe mẫu (5 phát hiện)
INSERT INTO public.inspection_items (
  id, repair_order_id, system_area, finding, severity, recommended_action, suggested_service_id, suggested_part_id
)
VALUES
  (
    '77777777-7777-4777-8777-777777777701',
    '66666666-6666-4666-8666-666666666601',
    'Động cơ & Bôi trơn',
    'Dầu động cơ đã sẫm màu, đến hạn thay định kỳ 5.000 km; lọc dầu bám cặn',
    'medium',
    'Thay dầu động cơ 5W-30 (4 lít) và thay lọc dầu chính hãng',
    '33333333-3333-4333-8333-333333333301',
    '44444444-4444-4444-8444-444444444401'
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    '66666666-6666-4666-8666-666666666601',
    'Hệ thống Phanh',
    'Má phanh trước mòn còn khoảng 2mm (gần chạm vạch cảnh báo), bề mặt đĩa phanh bình thường',
    'high',
    'Thay bộ má phanh trước gốm và vệ sinh cụm heo phanh 2 bánh trước',
    '33333333-3333-4333-8333-333333333303',
    '44444444-4444-4444-8444-444444444407'
  ),
  (
    '77777777-7777-4777-8777-777777777703',
    '66666666-6666-4666-8666-666666666601',
    'Điều hòa & Lọc gió',
    'Lọc gió điều hòa bám nhiều bụi mịn, giảm lưu lượng gió',
    'low',
    'Đề xuất thay lọc gió điều hòa than hoạt tính để khử mùi',
    NULL,
    '44444444-4444-4444-8444-444444444406'
  ),
  (
    '77777777-7777-4777-8777-777777777704',
    '66666666-6666-4666-8666-666666666603',
    'Điện & Ắc quy',
    'Đo CCA ắc quy chỉ đạt 42% dung lượng chuẩn, điện áp nghỉ 11.9V (yếu)',
    'high',
    'Thay ắc quy khô 12V - 60Ah mới và kiểm tra lại dòng sạc máy phát',
    '33333333-3333-4333-8333-333333333307',
    '44444444-4444-4444-8444-444444444409'
  ),
  (
    '77777777-7777-4777-8777-777777777705',
    '66666666-6666-4666-8666-666666666603',
    'Động cơ & Bôi trơn',
    'Mực nước làm mát dưới vạch LOW khoảng 1.5 cm',
    'low',
    'Kiểm tra đường ống và châm bổ sung nước làm mát pha sẵn',
    NULL,
    '44444444-4444-4444-8444-444444444402'
  )
ON CONFLICT (id) DO NOTHING;
