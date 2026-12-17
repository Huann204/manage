import { z } from "zod";

// ==================== SERVER SCHEMAS ====================

export const appointmentSchema = z.object({
  vehicle_id: z.string().trim().min(1, "Vui lòng chọn phương tiện đến hẹn"),
  scheduled_at: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn ngày giờ hẹn")
    .refine((val) => !Number.isNaN(new Date(val).getTime()), {
      message: "Thời gian hẹn không hợp lệ",
    })
    .transform((val) => new Date(val).toISOString()),
  service_request: z
    .string()
    .trim()
    .min(3, "Vui lòng mô tả nhu cầu sửa chữa hoặc bảo dưỡng")
    .max(500, "Nội dung yêu cầu tối đa 500 ký tự"),
  status: z
    .enum(["pending", "confirmed", "checked_in", "cancelled"])
    .default("pending"),
  notes: z
    .string()
    .trim()
    .max(500, "Ghi chú tối đa 500 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export const receptionSchema = z.object({
  appointment_id: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
  vehicle_id: z.string().trim().min(1, "Vui lòng chọn phương tiện vào xưởng"),
  odometer_km: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: "Số km (ODO) phải là số hợp lệ" })
      .int("Số km (ODO) phải là số nguyên")
      .min(0, "Số km (ODO) không được là số âm")
      .max(2000000, "Số km (ODO) vượt quá giới hạn")
  ),
  fuel_level: z.enum(["E", "1/4", "1/2", "3/4", "F"]).default("1/2"),
  customer_request: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập yêu cầu của khách hàng")
    .max(600, "Yêu cầu khách hàng tối đa 600 ký tự"),
  initial_condition: z
    .string()
    .trim()
    .min(3, "Vui lòng ghi nhận tình trạng ban đầu của xe")
    .max(600, "Tình trạng ban đầu tối đa 600 ký tự"),
  notes: z
    .string()
    .trim()
    .max(500, "Ghi chú tối đa 500 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export const inspectionItemSchema = z.object({
  system_area: z.string().trim().min(1, "Vui lòng chọn hệ thống kiểm tra"),
  finding: z
    .string()
    .trim()
    .min(3, "Vui lòng mô tả vấn đề phát hiện")
    .max(500, "Nội dung phát hiện tối đa 500 ký tự"),
  severity: z.enum(["low", "medium", "high"]).default("medium"),
  recommended_action: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập đề xuất sửa chữa/thay thế")
    .max(500, "Đề xuất xử lý tối đa 500 ký tự"),
  suggested_service_id: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .or(z.literal("NONE"))
    .transform((val) => (!val || val === "NONE" ? null : val)),
  suggested_part_id: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .or(z.literal("NONE"))
    .transform((val) => (!val || val === "NONE" ? null : val)),
});

export const createQuotationSchema = z.object({
  repair_order_id: z.string().trim().min(1, "Vui lòng chọn hồ sơ lượt xe"),
  title: z
    .string()
    .trim()
    .min(3, "Tiêu đề báo giá phải có ít nhất 3 ký tự")
    .max(150, "Tiêu đề báo giá tối đa 150 ký tự"),
  notes: z
    .string()
    .trim()
    .max(500, "Ghi chú tối đa 500 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
  import_from_inspection: z.boolean().default(true),
});

export const quotationItemSchema = z.object({
  item_type: z.enum(["service", "part"]),
  service_id: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .or(z.literal("CUSTOM"))
    .transform((val) => (!val || val === "CUSTOM" ? null : val)),
  part_id: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .or(z.literal("CUSTOM"))
    .transform((val) => (!val || val === "CUSTOM" ? null : val)),
  item_code: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập mã hạng mục")
    .max(30, "Mã hạng mục tối đa 30 ký tự")
    .transform((val) => val.toUpperCase()),
  item_name: z
    .string()
    .trim()
    .min(2, "Tên hạng mục phải có ít nhất 2 ký tự")
    .max(200, "Tên hạng mục tối đa 200 ký tự"),
  unit: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đơn vị tính")
    .max(30, "Đơn vị tính tối đa 30 ký tự"),
  quantity: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: "Số lượng phải là số hợp lệ" })
      .finite("Số lượng không hợp lệ")
      .gt(0, "Số lượng phải lớn hơn 0 (không được bằng 0 hoặc âm)")
      .max(10000, "Số lượng vượt quá giới hạn")
  ),
  unit_price: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: "Đơn giá phải là số hợp lệ" })
      .finite("Đơn giá không hợp lệ")
      .min(0, "Đơn giá không được là số âm")
      .max(1000000000, "Đơn giá vượt quá giới hạn")
  ),
});

export const updateItemApprovalSchema = z.object({
  approval_status: z.enum(["pending", "approved", "rejected"]),
  approval_note: z
    .string()
    .trim()
    .max(300, "Ghi chú duyệt tối đa 300 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export type AppointmentInput = z.infer<typeof appointmentSchema>;
export type ReceptionInput = z.infer<typeof receptionSchema>;
export type InspectionItemInput = z.infer<typeof inspectionItemSchema>;
export type CreateQuotationInput = z.infer<typeof createQuotationSchema>;
export type QuotationItemInput = z.infer<typeof quotationItemSchema>;
export type UpdateItemApprovalInput = z.infer<typeof updateItemApprovalSchema>;

// ==================== CLIENT FORM SCHEMAS ====================

export const appointmentFormSchema = z.object({
  vehicle_id: z.string().trim().min(1, "Vui lòng chọn phương tiện"),
  scheduled_at: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn ngày giờ hẹn")
    .refine((val) => !Number.isNaN(new Date(val).getTime()), {
      message: "Thời gian hẹn không hợp lệ",
    }),
  service_request: z
    .string()
    .trim()
    .min(3, "Vui lòng mô tả nhu cầu sửa chữa hoặc bảo dưỡng")
    .max(500, "Nội dung yêu cầu tối đa 500 ký tự"),
  status: z.enum(["pending", "confirmed", "checked_in", "cancelled"]),
  notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự"),
});

export const receptionFormSchema = z.object({
  appointment_id: z.string().trim(),
  vehicle_id: z.string().trim().min(1, "Vui lòng chọn phương tiện vào xưởng"),
  odometer_km: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập số km (ODO) khi tiếp nhận")
    .refine(
      (val) => {
        const n = Number(val);
        return Number.isInteger(n) && n >= 0 && n <= 2000000;
      },
      { message: "Số km (ODO) phải là số nguyên không âm" }
    ),
  fuel_level: z.enum(["E", "1/4", "1/2", "3/4", "F"]),
  customer_request: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập yêu cầu của khách hàng")
    .max(600, "Yêu cầu khách hàng tối đa 600 ký tự"),
  initial_condition: z
    .string()
    .trim()
    .min(3, "Vui lòng ghi nhận tình trạng ban đầu của xe")
    .max(600, "Tình trạng ban đầu tối đa 600 ký tự"),
  notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự"),
});

export const inspectionItemFormSchema = z.object({
  system_area: z.string().trim().min(1, "Vui lòng chọn hệ thống kiểm tra"),
  finding: z
    .string()
    .trim()
    .min(3, "Vui lòng mô tả vấn đề phát hiện")
    .max(500, "Nội dung phát hiện tối đa 500 ký tự"),
  severity: z.enum(["low", "medium", "high"]),
  recommended_action: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập đề xuất xử lý")
    .max(500, "Đề xuất xử lý tối đa 500 ký tự"),
  suggested_service_id: z.string().trim(),
  suggested_part_id: z.string().trim(),
});

export const createQuotationFormSchema = z.object({
  repair_order_id: z.string().trim().min(1, "Vui lòng chọn hồ sơ lượt xe"),
  title: z
    .string()
    .trim()
    .min(3, "Tiêu đề báo giá phải có ít nhất 3 ký tự")
    .max(150, "Tiêu đề báo giá tối đa 150 ký tự"),
  notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự"),
  import_from_inspection: z.boolean(),
});

export const quotationItemFormSchema = z.object({
  item_type: z.enum(["service", "part"]),
  service_id: z.string().trim(),
  part_id: z.string().trim(),
  item_code: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập mã hạng mục")
    .max(30, "Mã hạng mục tối đa 30 ký tự"),
  item_name: z
    .string()
    .trim()
    .min(2, "Tên hạng mục phải có ít nhất 2 ký tự")
    .max(200, "Tên hạng mục tối đa 200 ký tự"),
  unit: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đơn vị tính")
    .max(30, "Đơn vị tính tối đa 30 ký tự"),
  quantity: z
    .string()
    .trim()
    .min(1, "Không được để trống số lượng")
    .refine(
      (val) => {
        const n = Number(val);
        return Number.isFinite(n) && n > 0 && n <= 10000;
      },
      { message: "Số lượng phải lớn hơn 0 (không được bằng 0 hoặc số âm)" }
    ),
  unit_price: z
    .string()
    .trim()
    .min(1, "Không được để trống đơn giá")
    .refine(
      (val) => {
        const n = Number(val);
        return Number.isFinite(n) && n >= 0 && n <= 1000000000;
      },
      { message: "Đơn giá không được là số âm" }
    ),
});

export type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;
export type ReceptionFormValues = z.infer<typeof receptionFormSchema>;
export type InspectionItemFormValues = z.infer<typeof inspectionItemFormSchema>;
export type CreateQuotationFormValues = z.infer<typeof createQuotationFormSchema>;
export type QuotationItemFormValues = z.infer<typeof quotationItemFormSchema>;
