-- Dữ liệu mẫu Giai đoạn 1: Khách hàng, Xe, Danh mục Dịch vụ & Phụ tùng
-- Đồng bộ với src/lib/seed/foundation-seed.ts

-- 1. Khách hàng mẫu (6 khách)
INSERT INTO public.customers (id, code, full_name, phone, email, address, notes)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'KH-0001', 'Nguyễn Văn Hùng', '0901234567', 'hung.nguyen@gmail.com', '128 Nguyễn Trãi, Thanh Xuân, Hà Nội', 'Khách quen bảo dưỡng định kỳ mỗi 5.000 km'),
  ('11111111-1111-4111-8111-111111111102', 'KH-0002', 'Trần Thị Mai Lan', '0912345678', 'mailan.tran@gmail.com', '45 Hoàng Hoa Thám, Ba Đình, Hà Nội', 'Ưu tiên nhận xe vào sáng thứ 7'),
  ('11111111-1111-4111-8111-111111111103', 'KH-0003', 'Lê Minh Tuấn', '0987654321', 'tuan.le@congtyabc.vn', '88 Phạm Văn Đồng, Bắc Từ Liêm, Hà Nội', 'Xe công ty, cần xuất phiếu thanh toán chi tiết'),
  ('11111111-1111-4111-8111-111111111104', 'KH-0004', 'Phạm Quốc Bảo', '0933445566', NULL, '19 Lê Văn Lương, Cầu Giấy, Hà Nội', NULL),
  ('11111111-1111-4111-8111-111111111105', 'KH-0005', 'Hoàng Đức Thịnh', '0977889900', 'thinh.hd@yahoo.com', '210 Giải Phóng, Hoàng Mai, Hà Nội', 'Thường xuyên đi tỉnh, chú ý kiểm tra lốp và phanh'),
  ('11111111-1111-4111-8111-111111111106', 'KH-0006', 'Vũ Thị Thu Hà', '0966112233', 'thuha.vu@gmail.com', '74 Trần Duy Hưng, Cầu Giấy, Hà Nội', 'Sở hữu 2 xe gia đình')
ON CONFLICT (id) DO NOTHING;

-- 2. Phương tiện mẫu (8 xe)
INSERT INTO public.vehicles (id, customer_id, license_plate, license_plate_norm, brand, model, year, color, vin, last_odometer_km, notes)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', '30K-123.45', '30K12345', 'Toyota', 'Vios G', 2021, 'Trắng ngọc trai', 'RL4BW9F30M1001234', 45200, 'Đã thay ắc quy tháng 06/2026'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', '30G-556.88', '30G55688', 'Honda', 'CR-V L', 2020, 'Đen ánh', 'RLHRW1850L1005568', 68400, 'Xe gia đình đi cuối tuần'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111102', '30H-889.12', '30H88912', 'Mazda', 'CX-5 Premium', 2022, 'Đỏ pha lê', 'RL0KF5W60N1008891', 31500, NULL),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111103', '29A-741.25', '29A74125', 'Ford', 'Everest Titanium', 2019, 'Xám ghi', 'MPBUMFF50KX127412', 92000, 'Xe công tác đường dài'),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111104', '30L-456.78', '30L45678', 'Hyundai', 'Accent AT', 2023, 'Bạc', 'RLUFD41BAP1004567', 18500, NULL),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111105', '30E-992.01', '30E99201', 'Kia', 'Seltos Luxury', 2021, 'Cam đen', 'RLUEW81BMM1009920', 54000, 'Thường phản ánh tiếng ồn gầm trước'),
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111106', '30M-234.56', '30M23456', 'VinFast', 'VF 8 Eco', 2024, 'Xanh dương', 'RLLV81A10R1002345', 12400, 'Xe điện - kiểm tra lốp & phanh định kỳ'),
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111106', '29D-310.99', '29D31099', 'Mitsubishi', 'Xpander Cross', 2022, 'Trắng', 'RLUXT1W10N1003109', 41800, NULL)
ON CONFLICT (id) DO NOTHING;

-- 3. Danh mục Dịch vụ mẫu (8 dịch vụ)
INSERT INTO public.service_catalog (id, service_code, name, category, description, standard_price, is_active)
VALUES
  ('33333333-3333-4333-8333-333333333301', 'DV-001', 'Bảo dưỡng định kỳ cấp 5.000 km', 'Bảo dưỡng định kỳ', 'Thay dầu động cơ, kiểm tra lọc gió, áp suất lốp, nước làm mát và hệ thống đèn còi.', 250000, TRUE),
  ('33333333-3333-4333-8333-333333333302', 'DV-002', 'Bảo dưỡng định kỳ cấp 40.000 km (Cấp lớn)', 'Bảo dưỡng định kỳ', 'Kiểm tra toàn diện gầm bệ, vệ sinh kim phun buồng đốt, thay dầu số, lọc xăng, lọc gió, dầu phanh.', 1200000, TRUE),
  ('33333333-3333-4333-8333-333333333303', 'DV-003', 'Công kiểm tra & thay thế má phanh (1 cầu)', 'Phanh - Gầm', 'Tháo bánh, vệ sinh cụm heo phanh, tra mỡ ắc phanh, thay má phanh mới và xả gió kiểm tra độ ăn phanh.', 350000, TRUE),
  ('33333333-3333-4333-8333-333333333304', 'DV-004', 'Cân chỉnh thước lái & góc đặt bánh xe 3D', 'Phanh - Gầm', 'Đo và hiệu chỉnh góc chụm, camber, caster trên máy cân chỉnh điện tử; chạy thử kiểm tra vô-lăng.', 550000, TRUE),
  ('33333333-3333-4333-8333-333333333305', 'DV-005', 'Vệ sinh dàn lạnh điều hòa nội soi & nạp gas', 'Điện - Điều hòa', 'Kiểm tra rò rỉ đường ống, vệ sinh dàn lạnh bằng dung dịch chuyên dụng, hút chân không và nạp bổ sung gas R134a.', 650000, TRUE),
  ('33333333-3333-4333-8333-333333333306', 'DV-006', 'Chẩn đoán lỗi động cơ bằng máy đọc OBD-II', 'Động cơ - Hộp số', 'Kết nối máy chẩn đoán chuyên hãng, đọc mã lỗi ECU, phân tích thông số cảm biến và xóa lỗi sau xử lý.', 300000, TRUE),
  ('33333333-3333-4333-8333-333333333307', 'DV-007', 'Công thay ắc quy & kiểm tra hệ thống sạc', 'Điện - Điều hòa', 'Đo kiểm dòng khởi động CCA, máy phát điện, tháo lắp ắc quy mới và cài đặt lại thông số điện thân xe.', 150000, TRUE),
  ('33333333-3333-4333-8333-333333333308', 'DV-008', 'Sơn dặm cản trước / sau (1 chi tiết)', 'Đồng - Sơn', 'Xử lý bề mặt trầy xước, bả matit, sơn lót, pha màu vi tính và đánh bóng hoàn thiện.', 950000, FALSE)
ON CONFLICT (id) DO NOTHING;

-- 4. Danh mục Phụ tùng mẫu (12 phụ tùng)
INSERT INTO public.part_catalog (id, part_code, name, category, unit, reference_price, is_active, notes)
VALUES
  ('44444444-4444-4444-8444-444444444401', 'PT-001', 'Dầu động cơ tổng hợp toàn phần 5W-30', 'Dầu nhớt & Hóa chất', 'Lít', 240000, TRUE, 'Dùng cho đa số xe xăng đời mới'),
  ('44444444-4444-4444-8444-444444444402', 'PT-002', 'Nước làm mát động cơ pha sẵn (Xanh/Đỏ)', 'Dầu nhớt & Hóa chất', 'Bình', 220000, TRUE, 'Quy cách bình 4 lít'),
  ('44444444-4444-4444-8444-444444444403', 'PT-003', 'Dầu phanh DOT 4 cao cấp', 'Dầu nhớt & Hóa chất', 'Chai', 180000, TRUE, 'Chai 500ml'),
  ('44444444-4444-4444-8444-444444444404', 'PT-004', 'Lọc dầu động cơ chính hãng (Toyota/Honda/Hyundai)', 'Lọc các loại', 'Cái', 160000, TRUE, 'Giá tham khảo theo dòng xe phổ thông'),
  ('44444444-4444-4444-8444-444444444405', 'PT-005', 'Lọc gió động cơ', 'Lọc các loại', 'Cái', 320000, TRUE, NULL),
  ('44444444-4444-4444-8444-444444444406', 'PT-006', 'Lọc gió điều hòa than hoạt tính', 'Lọc các loại', 'Cái', 280000, TRUE, 'Khuyến nghị thay mỗi 10.000 - 15.000 km'),
  ('44444444-4444-4444-8444-444444444407', 'PT-007', 'Bộ má phanh trước gốm (Ceramic)', 'Hệ thống Phanh', 'Bộ', 1150000, TRUE, 'Bao gồm má phanh 2 bánh trước'),
  ('44444444-4444-4444-8444-444444444408', 'PT-008', 'Đĩa phanh trước thông gió', 'Hệ thống Phanh', 'Cái', 1450000, TRUE, NULL),
  ('44444444-4444-4444-8444-444444444409', 'PT-009', 'Ắc quy khô 12V - 60Ah (Varta/GS)', 'Điện - Ắc quy', 'Bình', 1750000, TRUE, 'Bảo hành tiêu chuẩn 12 tháng'),
  ('44444444-4444-4444-8444-444444444410', 'PT-010', 'Bugi đánh lửa Iridium (1 chiếc)', 'Động cơ - Đánh lửa', 'Cái', 290000, TRUE, 'Xe 4 máy thường thay 1 bộ 4 cái'),
  ('44444444-4444-4444-8444-444444444411', 'PT-011', 'Cặp gạt mưa silicon cao cấp', 'Gầm - Thân vỏ', 'Cặp', 390000, TRUE, NULL),
  ('44444444-4444-4444-8444-444444444412', 'PT-012', 'Rotuyn cân bằng trước (Mẫu cũ)', 'Gầm - Thân vỏ', 'Cái', 480000, FALSE, 'Ngừng sử dụng do đã chuyển sang mã OEM mới')
ON CONFLICT (id) DO NOTHING;
