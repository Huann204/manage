import { z } from "zod";
import { normalizeLicensePlate, normalizePhone } from "@/lib/utils/format";

// ==================== SERVER SCHEMAS (Server Actions) ====================

export const customerSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Họ tên khách hàng phải có ít nhất 2 ký tự")
    .max(120, "Họ tên không vượt quá 120 ký tự"),
  phone: z
    .string()
    .trim()
    .transform((val) => normalizePhone(val))
    .refine((val) => /^0\d{9,10}$/.test(val), {
      message: "Số điện thoại phải bắt đầu bằng 0 và gồm 10–11 chữ số",
    }),
  email: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "Email không đúng định dạng",
    })
    .transform((val) => (val ? val : null)),
  address: z
    .string()
    .trim()
    .max(255, "Địa chỉ tối đa 255 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
  notes: z
    .string()
    .trim()
    .max(500, "Ghi chú tối đa 500 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export const vehicleSchema = z.object({
  customer_id: z.string().trim().min(1, "Vui lòng chọn khách hàng sở hữu xe"),
  license_plate: z
    .string()
    .trim()
    .min(6, "Biển số xe không hợp lệ")
    .refine((val) => /^\d{2}[A-Z]{1,2}\d{4,5}$/.test(normalizeLicensePlate(val)), {
      message: "Biển số không đúng định dạng (ví dụ: 30K-123.45 hoặc 51H-1234)",
    }),
  brand: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập hoặc chọn hãng xe")
    .max(60, "Hãng xe tối đa 60 ký tự"),
  model: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập dòng xe")
    .max(80, "Dòng xe tối đa 80 ký tự"),
  year: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
    z
      .number({ invalid_type_error: "Năm sản xuất phải là số" })
      .int("Năm sản xuất phải là số nguyên")
      .min(1980, "Năm sản xuất từ 1980 trở lên")
      .max(2035, "Năm sản xuất không hợp lệ")
      .nullable()
  ),
  color: z
    .string()
    .trim()
    .max(40, "Màu sắc tối đa 40 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
  vin: z
    .string()
    .trim()
    .max(30, "Số khung (VIN) tối đa 30 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val.toUpperCase() : null)),
  last_odometer_km: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
    z
      .number({ invalid_type_error: "Số km (ODO) phải là số" })
      .int("Số km (ODO) phải là số nguyên")
      .min(0, "Số km (ODO) không được âm")
      .max(2000000, "Số km (ODO) không hợp lệ")
      .nullable()
  ),
  notes: z
    .string()
    .trim()
    .max(500, "Ghi chú tối đa 500 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export const serviceCatalogSchema = z.object({
  service_code: z
    .string()
    .trim()
    .min(2, "Mã dịch vụ phải có ít nhất 2 ký tự")
    .max(30, "Mã dịch vụ tối đa 30 ký tự")
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, "Tên dịch vụ phải có ít nhất 2 ký tự")
    .max(150, "Tên dịch vụ tối đa 150 ký tự"),
  category: z.string().trim().min(1, "Vui lòng chọn nhóm dịch vụ"),
  description: z
    .string()
    .trim()
    .min(3, "Vui lòng mô tả nội dung công việc")
    .max(600, "Nội dung công việc tối đa 600 ký tự"),
  standard_price: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: "Đơn giá dịch vụ phải là số hợp lệ" })
      .finite("Đơn giá dịch vụ không hợp lệ")
      .min(0, "Đơn giá dịch vụ không được là số âm")
      .max(1000000000, "Đơn giá vượt quá giới hạn cho phép")
  ),
  is_active: z.boolean().default(true),
});

export const partCatalogSchema = z.object({
  part_code: z
    .string()
    .trim()
    .min(2, "Mã phụ tùng phải có ít nhất 2 ký tự")
    .max(30, "Mã phụ tùng tối đa 30 ký tự")
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, "Tên phụ tùng phải có ít nhất 2 ký tự")
    .max(150, "Tên phụ tùng tối đa 150 ký tự"),
  category: z.string().trim().min(1, "Vui lòng chọn nhóm phụ tùng"),
  unit: z.string().trim().min(1, "Vui lòng chọn đơn vị tính"),
  reference_price: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: "Đơn giá phụ tùng phải là số hợp lệ" })
      .finite("Đơn giá phụ tùng không hợp lệ")
      .min(0, "Đơn giá phụ tùng không được là số âm")
      .max(1000000000, "Đơn giá vượt quá giới hạn cho phép")
  ),
  is_active: z.boolean().default(true),
  notes: z
    .string()
    .trim()
    .max(400, "Ghi chú tối đa 400 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export type CustomerInput = z.infer<typeof customerSchema>;
export type VehicleInput = z.infer<typeof vehicleSchema>;
export type ServiceCatalogInput = z.infer<typeof serviceCatalogSchema>;
export type PartCatalogInput = z.infer<typeof partCatalogSchema>;

// ==================== CLIENT FORM SCHEMAS (React Hook Form + zodResolver) ====================

export const customerFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Họ tên khách hàng phải có ít nhất 2 ký tự")
    .max(120, "Họ tên không vượt quá 120 ký tự"),
  phone: z
    .string()
    .trim()
    .refine((val) => /^0\d{9,10}$/.test(normalizePhone(val)), {
      message: "Số điện thoại phải bắt đầu bằng 0 và gồm 10–11 chữ số",
    }),
  email: z
    .string()
    .trim()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "Email không đúng định dạng",
    }),
  address: z.string().trim().max(255, "Địa chỉ tối đa 255 ký tự"),
  notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự"),
});

export const vehicleFormSchema = z.object({
  customer_id: z.string().trim().min(1, "Vui lòng chọn khách hàng sở hữu xe"),
  license_plate: z
    .string()
    .trim()
    .min(6, "Biển số xe không hợp lệ")
    .refine((val) => /^\d{2}[A-Z]{1,2}\d{4,5}$/.test(normalizeLicensePlate(val)), {
      message: "Biển số không đúng định dạng (ví dụ: 30K-123.45 hoặc 51H-1234)",
    }),
  brand: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập hoặc chọn hãng xe")
    .max(60, "Hãng xe tối đa 60 ký tự"),
  model: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập dòng xe")
    .max(80, "Dòng xe tối đa 80 ký tự"),
  year: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const n = Number(val);
        return Number.isInteger(n) && n >= 1980 && n <= 2035;
      },
      { message: "Năm sản xuất phải là số nguyên từ 1980 đến 2035" }
    ),
  color: z.string().trim().max(40, "Màu sắc tối đa 40 ký tự"),
  vin: z.string().trim().max(30, "Số khung (VIN) tối đa 30 ký tự"),
  last_odometer_km: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const n = Number(val);
        return Number.isInteger(n) && n >= 0 && n <= 2000000;
      },
      { message: "Số km (ODO) phải là số nguyên không âm" }
    ),
  notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự"),
});

export const serviceFormSchema = z.object({
  service_code: z
    .string()
    .trim()
    .min(2, "Mã dịch vụ phải có ít nhất 2 ký tự")
    .max(30, "Mã dịch vụ tối đa 30 ký tự"),
  name: z
    .string()
    .trim()
    .min(2, "Tên dịch vụ phải có ít nhất 2 ký tự")
    .max(150, "Tên dịch vụ tối đa 150 ký tự"),
  category: z.string().trim().min(1, "Vui lòng chọn nhóm dịch vụ"),
  description: z
    .string()
    .trim()
    .min(3, "Vui lòng mô tả nội dung công việc")
    .max(600, "Nội dung công việc tối đa 600 ký tự"),
  standard_price: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đơn giá dịch vụ")
    .refine(
      (val) => {
        const n = Number(val);
        return Number.isFinite(n) && n >= 0 && n <= 1000000000;
      },
      { message: "Đơn giá dịch vụ phải là số không âm hợp lệ" }
    ),
  is_active: z.boolean(),
});

export const partFormSchema = z.object({
  part_code: z
    .string()
    .trim()
    .min(2, "Mã phụ tùng phải có ít nhất 2 ký tự")
    .max(30, "Mã phụ tùng tối đa 30 ký tự"),
  name: z
    .string()
    .trim()
    .min(2, "Tên phụ tùng phải có ít nhất 2 ký tự")
    .max(150, "Tên phụ tùng tối đa 150 ký tự"),
  category: z.string().trim().min(1, "Vui lòng chọn nhóm phụ tùng"),
  unit: z.string().trim().min(1, "Vui lòng chọn đơn vị tính"),
  reference_price: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đơn giá phụ tùng")
    .refine(
      (val) => {
        const n = Number(val);
        return Number.isFinite(n) && n >= 0 && n <= 1000000000;
      },
      { message: "Đơn giá phụ tùng phải là số không âm hợp lệ" }
    ),
  is_active: z.boolean(),
  notes: z.string().trim().max(400, "Ghi chú tối đa 400 ký tự"),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;
export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;
export type ServiceFormValues = z.infer<typeof serviceFormSchema>;
export type PartFormValues = z.infer<typeof partFormSchema>;
