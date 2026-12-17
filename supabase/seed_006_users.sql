-- Dữ liệu mẫu Giai đoạn 4: 4 tài khoản đại diện 4 vai trò phân quyền (mật khẩu mặc định: 123456)
-- Lưu ý: password_hash được tạo bằng scrypt (salt: autocaredms2026seed) cho mật khẩu "123456"

INSERT INTO public.app_users (
  id,
  username,
  full_name,
  role,
  password_hash,
  phone,
  is_active
)
VALUES
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
    'admin',
    'Nguyễn Hoàng Quản',
    'admin',
    'scrypt$autocaredms2026seed$d78f27a190c395cf7ecb8de2e98b17feeb983e49c39713fd7d566e55e99b737f22693174493664435369899de40d64f8f810a8632f2528ec04bf0152d401e323',
    '0901000001',
    TRUE
  ),
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2',
    'covan',
    'Phạm Minh Hiếu',
    'advisor',
    'scrypt$autocaredms2026seed$d78f27a190c395cf7ecb8de2e98b17feeb983e49c39713fd7d566e55e99b737f22693174493664435369899de40d64f8f810a8632f2528ec04bf0152d401e323',
    '0901000002',
    TRUE
  ),
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee3',
    'ktv',
    'Lê Văn Hải',
    'technician',
    'scrypt$autocaredms2026seed$d78f27a190c395cf7ecb8de2e98b17feeb983e49c39713fd7d566e55e99b737f22693174493664435369899de40d64f8f810a8632f2528ec04bf0152d401e323',
    '0903222333',
    TRUE
  ),
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee4',
    'thungan',
    'Trần Ngọc Mai',
    'cashier',
    'scrypt$autocaredms2026seed$d78f27a190c395cf7ecb8de2e98b17feeb983e49c39713fd7d566e55e99b737f22693174493664435369899de40d64f8f810a8632f2528ec04bf0152d401e323',
    '0901000004',
    TRUE
  )
ON CONFLICT (id) DO NOTHING;
