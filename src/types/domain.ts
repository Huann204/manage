export interface Customer {
  id: string;
  code: string;
  full_name: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  customer_id: string;
  license_plate: string;
  license_plate_norm: string;
  brand: string;
  model: string;
  year: number | null;
  color: string | null;
  vin: string | null;
  last_odometer_km: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerSummaryVehicle {
  id: string;
  license_plate: string;
  brand: string;
  model: string;
  year: number | null;
}

export interface CustomerListItem extends Customer {
  vehicle_count: number;
  vehicles: CustomerSummaryVehicle[];
}

export interface CustomerWithVehicles extends Customer {
  vehicles: Vehicle[];
}

export interface VehicleWithCustomer extends Vehicle {
  customer: {
    id: string;
    code: string;
    full_name: string;
    phone: string;
  };
}

export interface ServiceCatalogItem {
  id: string;
  service_code: string;
  name: string;
  category: string;
  description: string;
  standard_price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PartCatalogItem {
  id: string;
  part_code: string;
  name: string;
  category: string;
  unit: string;
  reference_price: number;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ==================== GIAI ĐOẠN 2A: LỊCH HẸN, TIẾP NHẬN & KIỂM TRA ====================

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "checked_in"
  | "cancelled";

export type RepairOrderStatus =
  | "received"
  | "inspecting"
  | "quoted"
  | "repairing"
  | "qc_pending"
  | "ready_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "unpaid" | "partial" | "paid";

export type FuelLevel = "E" | "1/4" | "1/2" | "3/4" | "F";

export type InspectionSeverity = "low" | "medium" | "high";

export interface Appointment {
  id: string;
  code: string;
  customer_id: string;
  vehicle_id: string;
  scheduled_at: string;
  service_request: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppointmentWithRelations extends Appointment {
  customer: {
    id: string;
    code: string;
    full_name: string;
    phone: string;
  };
  vehicle: {
    id: string;
    license_plate: string;
    brand: string;
    model: string;
    year: number | null;
    last_odometer_km: number | null;
  };
  repair_order?: {
    id: string;
    code: string;
    status: RepairOrderStatus;
  } | null;
}

export interface RepairOrder {
  id: string;
  code: string;
  appointment_id: string | null;
  customer_id: string;
  vehicle_id: string;
  received_at: string;
  odometer_km: number;
  fuel_level: FuelLevel;
  customer_request: string;
  initial_condition: string;
  status: RepairOrderStatus;
  payment_status: PaymentStatus;
  total_amount: number;
  paid_amount: number;
  delivered_at: string | null;
  work_order_code: string | null;
  work_order_created_at: string | null;
  handover_receiver_name: string | null;
  handover_odometer_km: number | null;
  handover_notes: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RepairOrderWithRelations extends RepairOrder {
  customer: {
    id: string;
    code: string;
    full_name: string;
    phone: string;
  };
  vehicle: {
    id: string;
    license_plate: string;
    brand: string;
    model: string;
    year: number | null;
    color: string | null;
  };
  appointment?: {
    id: string;
    code: string;
    scheduled_at: string;
  } | null;
  inspection_count: number;
}

export interface InspectionItem {
  id: string;
  repair_order_id: string;
  system_area: string;
  finding: string;
  severity: InspectionSeverity;
  recommended_action: string;
  suggested_service_id: string | null;
  suggested_part_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface InspectionItemWithCatalog extends InspectionItem {
  suggested_service: {
    id: string;
    service_code: string;
    name: string;
    standard_price: number;
  } | null;
  suggested_part: {
    id: string;
    part_code: string;
    name: string;
    unit: string;
    reference_price: number;
  } | null;
}

// ==================== GIAI ĐOẠN 2B: BÁO GIÁ & DUYỆT HẠNG MỤC ====================

export type QuotationStatus = "draft" | "sent" | "finalized";
export type QuotationItemType = "service" | "part";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface Quotation {
  id: string;
  code: string;
  repair_order_id: string;
  version_number: number;
  is_supplementary: boolean;
  title: string;
  status: QuotationStatus;
  total_quoted: number;
  total_approved: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuotationItem {
  id: string;
  quotation_id: string;
  item_type: QuotationItemType;
  service_id: string | null;
  part_id: string | null;
  item_code: string;
  item_name: string;
  unit: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  approval_status: ApprovalStatus;
  approval_note: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuotationWithItems extends Quotation {
  items: QuotationItem[];
}

export interface QuotationListItem extends Quotation {
  item_count: number;
  approved_count: number;
  rejected_count: number;
  pending_count: number;
  repair_order: {
    id: string;
    code: string;
    status: RepairOrderStatus;
    odometer_km: number;
  };
  customer: {
    id: string;
    code: string;
    full_name: string;
    phone: string;
  };
  vehicle: {
    id: string;
    license_plate: string;
    brand: string;
    model: string;
    year: number | null;
  };
}

export interface RepairOrderDetail extends RepairOrderWithRelations {
  inspection_items: InspectionItemWithCatalog[];
  quotations: QuotationWithItems[];
  work_order_tasks: WorkOrderTaskWithTechnician[];
  payments: Payment[];
}

// ==================== GIAI ĐOẠN 3A: LỆNH SỬA CHỮA, KTV, QC & BÀN GIAO ====================

export type WorkOrderTaskStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "rework";

export type QcStatus = "pending" | "passed" | "failed";

export interface Technician {
  id: string;
  code: string;
  full_name: string;
  specialty: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkOrderTask {
  id: string;
  repair_order_id: string;
  quotation_item_id: string | null;
  task_code: string;
  task_name: string;
  item_type: QuotationItemType;
  unit: string;
  quantity: number;
  technician_id: string | null;
  task_status: WorkOrderTaskStatus;
  qc_status: QcStatus;
  qc_note: string | null;
  qc_checked_at: string | null;
  rework_count: number;
  work_notes: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkOrderTaskWithTechnician extends WorkOrderTask {
  technician: {
    id: string;
    code: string;
    full_name: string;
    specialty: string;
  } | null;
}

export interface WorkOrderSummaryItem {
  repair_order_id: string;
  repair_order_code: string;
  work_order_code: string | null;
  work_order_created_at: string | null;
  status: RepairOrderStatus;
  received_at: string;
  delivered_at: string | null;
  odometer_km: number;
  total_approved_amount: number;
  approved_item_count: number;
  unsynced_approved_count: number;
  task_count: number;
  pending_count: number;
  in_progress_count: number;
  completed_count: number;
  rework_count: number;
  qc_passed_count: number;
  qc_failed_count: number;
  technicians: { id: string; code: string; full_name: string }[];
  customer: {
    id: string;
    code: string;
    full_name: string;
    phone: string;
  };
  vehicle: {
    id: string;
    license_plate: string;
    brand: string;
    model: string;
    year: number | null;
  };
}

export interface FoundationStats {
  totalCustomers: number;
  totalVehicles: number;
  activeServices: number;
  totalServices: number;
  activeParts: number;
  totalParts: number;
  pendingAppointments: number;
  activeRepairOrders: number;
  cashBalance: number;
  totalDebt: number;
  recentVehicles: VehicleWithCustomer[];
  recentRepairOrders: RepairOrderWithRelations[];
}

// ==================== GIAI ĐOẠN 3B: THANH TOÁN, QUỸ THU CHI & CÔNG NỢ ====================

export type PaymentMethod = "cash" | "bank_transfer" | "card";
export type PaymentKind = "deposit" | "partial" | "final";
export type CashflowType = "income" | "expense";

export interface Payment {
  id: string;
  code: string;
  repair_order_id: string;
  customer_id: string;
  payment_date: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_kind: PaymentKind;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CashflowTransaction {
  id: string;
  code: string;
  tx_type: CashflowType;
  category: string;
  transaction_date: string;
  amount: number;
  payment_method: PaymentMethod;
  description: string;
  repair_order_id: string | null;
  payment_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CashflowTransactionWithRelations extends CashflowTransaction {
  repair_order?: {
    id: string;
    code: string;
    license_plate: string;
    customer_name: string;
  } | null;
}

export interface RepairOrderDebtItem {
  repair_order_id: string;
  repair_order_code: string;
  status: RepairOrderStatus;
  payment_status: PaymentStatus;
  received_at: string;
  delivered_at: string | null;
  total_amount: number;
  paid_amount: number;
  remaining_amount: number;
  payment_count: number;
  customer: {
    id: string;
    code: string;
    full_name: string;
    phone: string;
  };
  vehicle: {
    id: string;
    license_plate: string;
    brand: string;
    model: string;
  };
}

export interface CustomerDebtSummary {
  customer_id: string;
  customer_code: string;
  full_name: string;
  phone: string;
  order_count: number;
  total_amount: number;
  paid_amount: number;
  remaining_amount: number;
}

export interface FinanceSummary {
  totalIncome: number;
  totalExpense: number;
  cashBalance: number;
  totalReceivable: number;
  totalPaid: number;
  totalDebt: number;
  unpaidOrdersCount: number;
}

export type ActionResult<T = void> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

export const SERVICE_CATEGORIES = [
  "Bảo dưỡng định kỳ",
  "Động cơ - Hộp số",
  "Phanh - Gầm",
  "Điện - Điều hòa",
  "Đồng - Sơn",
  "Chẩn đoán & Khác",
] as const;

export const PART_CATEGORIES = [
  "Dầu nhớt & Hóa chất",
  "Lọc các loại",
  "Hệ thống Phanh",
  "Điện - Ắc quy",
  "Động cơ - Đánh lửa",
  "Gầm - Thân vỏ",
  "Điều hòa",
  "Vật tư tiêu hao",
] as const;

export const PART_UNITS = [
  "Cái",
  "Bộ",
  "Lít",
  "Bình",
  "Chai",
  "Cặp",
  "Mét",
  "Hộp",
] as const;

export const POPULAR_CAR_BRANDS = [
  "Toyota",
  "Hyundai",
  "Kia",
  "Mazda",
  "Honda",
  "Ford",
  "Mitsubishi",
  "VinFast",
  "Mercedes-Benz",
  "BMW",
  "Suzuki",
  "Nissan",
] as const;

export const FUEL_LEVELS: readonly { value: FuelLevel; label: string }[] = [
  { value: "E", label: "Cạn (E)" },
  { value: "1/4", label: "1/4 bình" },
  { value: "1/2", label: "1/2 bình" },
  { value: "3/4", label: "3/4 bình" },
  { value: "F", label: "Đầy (F)" },
] as const;

export const INSPECTION_AREAS = [
  "Động cơ & Bôi trơn",
  "Hệ thống Phanh",
  "Hệ thống Treo & Gầm",
  "Lốp & Thước lái",
  "Điện & Ắc quy",
  "Điều hòa & Lọc gió",
  "Đèn, Còi & Gạt mưa",
  "Thân vỏ & Khác",
] as const;

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; variant: "warning" | "default" | "success" | "secondary" }
> = {
  pending: { label: "Chờ xác nhận", variant: "warning" },
  confirmed: { label: "Đã xác nhận", variant: "default" },
  checked_in: { label: "Đã tiếp nhận", variant: "success" },
  cancelled: { label: "Đã hủy", variant: "secondary" },
};

export const REPAIR_ORDER_STATUS_META: Record<
  RepairOrderStatus,
  { label: string; step: number; variant: "warning" | "default" | "success" | "secondary" | "destructive" }
> = {
  received: { label: "Mới tiếp nhận", step: 2, variant: "default" },
  inspecting: { label: "Đang kiểm tra", step: 3, variant: "warning" },
  quoted: { label: "Đã lập báo giá", step: 4, variant: "default" },
  repairing: { label: "Đang sửa chữa", step: 5, variant: "warning" },
  qc_pending: { label: "Chờ kiểm tra CL", step: 7, variant: "warning" },
  ready_for_delivery: { label: "Chờ bàn giao", step: 8, variant: "success" },
  delivered: { label: "Đã bàn giao", step: 8, variant: "success" },
  cancelled: { label: "Đã hủy", step: 0, variant: "secondary" },
};

export const INSPECTION_SEVERITY_META: Record<
  InspectionSeverity,
  { label: string; variant: "destructive" | "warning" | "secondary" }
> = {
  high: { label: "Cần xử lý ngay", variant: "destructive" },
  medium: { label: "Nên làm", variant: "warning" },
  low: { label: "Theo dõi", variant: "secondary" },
};

export const QUOTATION_STATUS_META: Record<
  QuotationStatus,
  { label: string; variant: "secondary" | "warning" | "success" }
> = {
  draft: { label: "Nháp", variant: "secondary" },
  sent: { label: "Đã gửi khách", variant: "warning" },
  finalized: { label: "Đã chốt duyệt", variant: "success" },
};

export const APPROVAL_STATUS_META: Record<
  ApprovalStatus,
  { label: string; variant: "warning" | "success" | "destructive" }
> = {
  pending: { label: "Chờ duyệt", variant: "warning" },
  approved: { label: "Khách đồng ý", variant: "success" },
  rejected: { label: "Khách từ chối", variant: "destructive" },
};

export const WORK_TASK_STATUS_META: Record<
  WorkOrderTaskStatus,
  { label: string; variant: "secondary" | "default" | "success" | "destructive" }
> = {
  pending: { label: "Chờ làm", variant: "secondary" },
  in_progress: { label: "Đang sửa", variant: "default" },
  completed: { label: "Đã xong", variant: "success" },
  rework: { label: "Cần làm lại", variant: "destructive" },
};

export const QC_STATUS_META: Record<
  QcStatus,
  { label: string; variant: "warning" | "success" | "destructive" }
> = {
  pending: { label: "Chờ QC", variant: "warning" },
  passed: { label: "Đạt QC", variant: "success" },
  failed: { label: "Không đạt QC", variant: "destructive" },
};

export const TECHNICIAN_SPECIALTIES = [
  "Động cơ & Bảo dưỡng nhanh",
  "Phanh, Gầm & Thước lái",
  "Điện, Ắc quy & Điều hòa",
  "Đồng - Sơn & Thân vỏ",
  "Chẩn đoán & Sửa chữa tổng hợp",
] as const;

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; variant: "destructive" | "warning" | "success" }
> = {
  unpaid: { label: "Chưa thanh toán", variant: "destructive" },
  partial: { label: "Thanh toán 1 phần", variant: "warning" },
  paid: { label: "Đã thanh toán đủ", variant: "success" },
};

export const PAYMENT_METHOD_META: Record<PaymentMethod, string> = {
  cash: "Tiền mặt",
  bank_transfer: "Chuyển khoản",
  card: "Thẻ / POS",
};

export const PAYMENT_KIND_META: Record<PaymentKind, string> = {
  deposit: "Đặt cọc",
  partial: "Thanh toán đợt",
  final: "Tất toán cuối",
};

export const INCOME_CATEGORIES = [
  "Thu thanh toán sửa chữa",
  "Thu đặt cọc dịch vụ",
  "Thu khác",
] as const;

export const EXPENSE_CATEGORIES = [
  "Chi mua phụ tùng & vật tư",
  "Chi gia công ngoài",
  "Chi vận hành & dụng cụ",
  "Chi lương & phụ cấp",
  "Chi khác",
] as const;

// ==================== GIAI ĐOẠN 4: ĐĂNG NHẬP & PHÂN QUYỀN (AUTH + RBAC) ====================

export type UserRole = "admin" | "advisor" | "technician" | "cashier";

export interface AppUser {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppUserRecord extends AppUser {
  password_hash: string;
}

export interface SessionUser {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
}

export const USER_ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    description: string;
    variant: "default" | "success" | "warning" | "secondary";
  }
> = {
  admin: {
    label: "Quản lý xưởng",
    shortLabel: "Quản lý",
    description:
      "Toàn quyền vận hành xưởng, quản lý danh mục giá, nhân sự kỹ thuật và phân quyền tài khoản.",
    variant: "default",
  },
  advisor: {
    label: "Cố vấn dịch vụ",
    shortLabel: "Cố vấn DV",
    description:
      "Đặt lịch, tiếp nhận xe, kiểm tra, lập báo giá, điều phối lệnh sửa chữa, QC và bàn giao xe.",
    variant: "success",
  },
  technician: {
    label: "Kỹ thuật viên",
    shortLabel: "Kỹ thuật viên",
    description:
      "Xem hồ sơ tiếp nhận, ghi nhận kiểm tra xe, xem lệnh sửa chữa và cập nhật tiến độ sửa chữa.",
    variant: "warning",
  },
  cashier: {
    label: "Thu ngân / Kế toán",
    shortLabel: "Thu ngân",
    description:
      "Thu tiền thanh toán nhiều đợt, xuất phiếu thanh toán, quản lý Sổ quỹ Thu – Chi và Công nợ.",
    variant: "secondary",
  },
};
