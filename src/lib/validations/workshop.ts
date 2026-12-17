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

export const technicianSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Họ tên kỹ thuật viên phải có ít nhất 2 ký tự")
    .max(100, "Họ tên tối đa 100 ký tự"),
  specialty: z
    .string()
    .trim()
    .min(2, "Vui lòng chọn hoặc nhập chuyên môn")
    .max(100, "Chuyên môn tối đa 100 ký tự"),
  phone: z
    .string()
    .trim()
    .max(20, "Số điện thoại tối đa 20 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export const qcFailSchema = z.object({
  qc_note: z
    .string()
    .trim()
    .min(3, "Vui lòng ghi rõ lý do không đạt QC để kỹ thuật viên sửa lại")
    .max(500, "Ghi chú QC tối đa 500 ký tự"),
});

export const handoverSchema = z.object({
  handover_receiver_name: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập họ tên người nhận xe")
    .max(100, "Tên người nhận tối đa 100 ký tự"),
  handover_odometer_km: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: "Số km khi bàn giao phải là số hợp lệ" })
      .int("Số km khi bàn giao phải là số nguyên")
      .min(0, "Số km không được là số âm")
      .max(2000000, "Số km vượt quá giới hạn")
  ),
  handover_notes: z
    .string()
    .trim()
    .max(600, "Ghi chú bàn giao tối đa 600 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export const paymentSchema = z.object({
  repair_order_id: z.string().trim().min(1, "Vui lòng chọn hồ sơ sửa chữa"),
  amount: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: "Số tiền thanh toán phải là số hợp lệ" })
      .finite("Số tiền không hợp lệ")
      .gt(0, "Số tiền thanh toán phải lớn hơn 0")
      .max(10000000000, "Số tiền vượt quá giới hạn")
  ),
  payment_method: z.enum(["cash", "bank_transfer", "card"]).default("cash"),
  payment_kind: z.enum(["deposit", "partial", "final"]).default("partial"),
  payment_date: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((val) => {
      if (!val) return new Date().toISOString();
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
    }),
  notes: z
    .string()
    .trim()
    .max(500, "Ghi chú tối đa 500 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export const cashflowSchema = z.object({
  tx_type: z.enum(["income", "expense"]),
  category: z
    .string()
    .trim()
    .min(2, "Vui lòng chọn nhóm giao dịch")
    .max(100, "Nhóm giao dịch tối đa 100 ký tự"),
  amount: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: "Số tiền giao dịch phải là số hợp lệ" })
      .finite("Số tiền không hợp lệ")
      .gt(0, "Số tiền giao dịch phải lớn hơn 0")
      .max(10000000000, "Số tiền vượt quá giới hạn")
  ),
  payment_method: z.enum(["cash", "bank_transfer", "card"]).default("cash"),
  transaction_date: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((val) => {
      if (!val) return new Date().toISOString();
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
    }),
  description: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập nội dung giao dịch (ít nhất 3 ký tự)")
    .max(300, "Nội dung giao dịch tối đa 300 ký tự"),
  notes: z
    .string()
    .trim()
    .max(500, "Ghi chú tối đa 500 ký tự")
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
export type TechnicianInput = z.infer<typeof technicianSchema>;
export type QcFailInput = z.infer<typeof qcFailSchema>;
export type HandoverInput = z.infer<typeof handoverSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type CashflowInput = z.infer<typeof cashflowSchema>;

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

export const technicianFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Họ tên kỹ thuật viên phải có ít nhất 2 ký tự")
    .max(100, "Họ tên tối đa 100 ký tự"),
  specialty: z
    .string()
    .trim()
    .min(2, "Vui lòng chọn chuyên môn")
    .max(100, "Chuyên môn tối đa 100 ký tự"),
  phone: z.string().trim().max(20, "Số điện thoại tối đa 20 ký tự"),
});

export const handoverFormSchema = z.object({
  handover_receiver_name: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập họ tên người nhận xe")
    .max(100, "Tên người nhận tối đa 100 ký tự"),
  handover_odometer_km: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập số km (ODO) lúc bàn giao")
    .refine(
      (val) => {
        const n = Number(val);
        return Number.isInteger(n) && n >= 0 && n <= 2000000;
      },
      { message: "Số km (ODO) phải là số nguyên không âm" }
    ),
  handover_notes: z.string().trim().max(600, "Ghi chú tối đa 600 ký tự"),
});

export const paymentFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập số tiền thanh toán")
    .refine(
      (val) => {
        const n = Number(val);
        return Number.isFinite(n) && n > 0 && n <= 10000000000;
      },
      { message: "Số tiền thanh toán phải lớn hơn 0" }
    ),
  payment_method: z.enum(["cash", "bank_transfer", "card"]),
  payment_kind: z.enum(["deposit", "partial", "final"]),
  payment_date: z.string().trim(),
  notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự"),
});

export const cashflowFormSchema = z.object({
  tx_type: z.enum(["income", "expense"]),
  category: z
    .string()
    .trim()
    .min(2, "Vui lòng chọn nhóm giao dịch")
    .max(100, "Nhóm giao dịch tối đa 100 ký tự"),
  amount: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập số tiền giao dịch")
    .refine(
      (val) => {
        const n = Number(val);
        return Number.isFinite(n) && n > 0 && n <= 10000000000;
      },
      { message: "Số tiền giao dịch phải lớn hơn 0" }
    ),
  payment_method: z.enum(["cash", "bank_transfer", "card"]),
  transaction_date: z.string().trim(),
  description: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập nội dung giao dịch")
    .max(300, "Nội dung giao dịch tối đa 300 ký tự"),
  notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự"),
});

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập tên đăng nhập")
    .max(50, "Tên đăng nhập tối đa 50 ký tự")
    .transform((val) => val.toLowerCase()),
  password: z
    .string()
    .min(1, "Vui lòng nhập mật khẩu")
    .max(100, "Mật khẩu tối đa 100 ký tự"),
});

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Tên đăng nhập tối thiểu 3 ký tự")
    .max(40, "Tên đăng nhập tối đa 40 ký tự")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới"
    )
    .transform((val) => val.toLowerCase()),
  full_name: z
    .string()
    .trim()
    .min(2, "Họ tên phải có ít nhất 2 ký tự")
    .max(100, "Họ tên tối đa 100 ký tự"),
  role: z.enum(["admin", "advisor", "technician", "cashier"]),
  password: z
    .string()
    .min(6, "Mật khẩu phải có ít nhất 6 ký tự")
    .max(100, "Mật khẩu tối đa 100 ký tự"),
  phone: z
    .string()
    .trim()
    .max(20, "Số điện thoại tối đa 20 ký tự")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : null)),
});

export const resetPasswordSchema = z.object({
  new_password: z
    .string()
    .min(6, "Mật khẩu mới phải có ít nhất 6 ký tự")
    .max(100, "Mật khẩu tối đa 100 ký tự"),
});

export const loginFormSchema = z.object({
  username: z.string().trim().min(2, "Vui lòng nhập tên đăng nhập"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export const createUserFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Tên đăng nhập tối thiểu 3 ký tự")
    .max(40, "Tên đăng nhập tối đa 40 ký tự")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Tên đăng nhập chỉ gồm chữ không dấu, số, ., -, _"
    ),
  full_name: z
    .string()
    .trim()
    .min(2, "Họ tên phải có ít nhất 2 ký tự")
    .max(100, "Họ tên tối đa 100 ký tự"),
  role: z.enum(["admin", "advisor", "technician", "cashier"]),
  password: z
    .string()
    .min(6, "Mật khẩu tối thiểu 6 ký tự")
    .max(100, "Mật khẩu tối đa 100 ký tự"),
  phone: z.string().trim().max(20, "Số điện thoại tối đa 20 ký tự"),
});

export const resetPasswordFormSchema = z.object({
  new_password: z
    .string()
    .min(6, "Mật khẩu mới tối thiểu 6 ký tự")
    .max(100, "Mật khẩu tối đa 100 ký tự"),
});

export type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;
export type ReceptionFormValues = z.infer<typeof receptionFormSchema>;
export type InspectionItemFormValues = z.infer<typeof inspectionItemFormSchema>;
export type CreateQuotationFormValues = z.infer<typeof createQuotationFormSchema>;
export type QuotationItemFormValues = z.infer<typeof quotationItemFormSchema>;
export type TechnicianFormValues = z.infer<typeof technicianFormSchema>;
export type HandoverFormValues = z.infer<typeof handoverFormSchema>;
export type PaymentFormValues = z.infer<typeof paymentFormSchema>;
export type CashflowFormValues = z.infer<typeof cashflowFormSchema>;
export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type CreateUserFormValues = z.infer<typeof createUserFormSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
