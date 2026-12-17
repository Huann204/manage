export type DataMode = "supabase" | "local-demo";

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
}

export interface FoundationStats {
  mode: DataMode;
  totalCustomers: number;
  totalVehicles: number;
  activeServices: number;
  totalServices: number;
  activeParts: number;
  totalParts: number;
  pendingAppointments: number;
  activeRepairOrders: number;
  recentVehicles: VehicleWithCustomer[];
  recentRepairOrders: RepairOrderWithRelations[];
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
