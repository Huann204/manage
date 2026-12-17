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

export interface FoundationStats {
  mode: DataMode;
  totalCustomers: number;
  totalVehicles: number;
  activeServices: number;
  totalServices: number;
  activeParts: number;
  totalParts: number;
  recentVehicles: VehicleWithCustomer[];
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
