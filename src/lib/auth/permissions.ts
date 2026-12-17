import type { UserRole } from "@/types/domain";

export type Permission =
  | "dashboard:view"
  | "appointments:view"
  | "appointments:manage"
  | "receptions:view"
  | "receptions:manage"
  | "inspections:manage"
  | "quotations:view"
  | "quotations:manage"
  | "work_orders:view"
  | "work_orders:manage"
  | "tasks:update_progress"
  | "qc:manage"
  | "handover:manage"
  | "payments:view"
  | "finance:view"
  | "finance:manage"
  | "customers:view"
  | "customers:manage"
  | "catalog:view"
  | "catalog:manage"
  | "users:manage";

const ALL_ROLES: UserRole[] = ["admin", "advisor", "technician", "cashier"];

const PERMISSION_ROLES: Record<Permission, UserRole[]> = {
  "dashboard:view": ALL_ROLES,
  "appointments:view": ["admin", "advisor"],
  "appointments:manage": ["admin", "advisor"],
  "receptions:view": ALL_ROLES,
  "receptions:manage": ["admin", "advisor"],
  "inspections:manage": ["admin", "advisor", "technician"],
  "quotations:view": ["admin", "advisor", "cashier"],
  "quotations:manage": ["admin", "advisor"],
  "work_orders:view": ["admin", "advisor", "technician"],
  "work_orders:manage": ["admin", "advisor"],
  "tasks:update_progress": ["admin", "advisor", "technician"],
  "qc:manage": ["admin", "advisor"],
  "handover:manage": ["admin", "advisor"],
  "payments:view": ["admin", "advisor", "cashier"],
  "finance:view": ["admin", "cashier"],
  "finance:manage": ["admin", "cashier"],
  "customers:view": ["admin", "advisor", "cashier"],
  "customers:manage": ["admin", "advisor"],
  "catalog:view": ["admin", "advisor", "cashier"],
  "catalog:manage": ["admin"],
  "users:manage": ["admin"],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return PERMISSION_ROLES[permission]?.includes(role) ?? false;
}

const ROUTE_PERMISSION_RULES: Array<{
  prefix: string;
  permission: Permission;
}> = [
  { prefix: "/appointments", permission: "appointments:view" },
  { prefix: "/receptions", permission: "receptions:view" },
  { prefix: "/quotations", permission: "quotations:view" },
  { prefix: "/work-orders", permission: "work_orders:view" },
  { prefix: "/finance", permission: "finance:view" },
  { prefix: "/customers", permission: "customers:view" },
  { prefix: "/vehicles", permission: "customers:view" },
  { prefix: "/catalog", permission: "catalog:view" },
  { prefix: "/users", permission: "users:manage" },
];

export function canAccessRoute(role: UserRole, pathname: string): boolean {
  if (pathname === "/" || pathname === "/forbidden" || pathname === "/login") {
    return true;
  }

  for (const rule of ROUTE_PERMISSION_RULES) {
    if (pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)) {
      return hasPermission(role, rule.permission);
    }
  }

  return true;
}

export interface RolePermissionMatrixRow {
  module: string;
  admin: string;
  advisor: string;
  technician: string;
  cashier: string;
}

export const ROLE_PERMISSION_MATRIX: RolePermissionMatrixRow[] = [
  {
    module: "Lịch hẹn & Tiếp nhận xe",
    admin: "Toàn quyền",
    advisor: "Toàn quyền",
    technician: "Chỉ xem hồ sơ",
    cashier: "Chỉ xem hồ sơ",
  },
  {
    module: "Kiểm tra tình trạng xe",
    admin: "Ghi nhận / Xóa",
    advisor: "Ghi nhận / Xóa",
    technician: "Ghi nhận / Xóa",
    cashier: "Không có",
  },
  {
    module: "Báo giá & Duyệt hạng mục",
    admin: "Lập, sửa & duyệt",
    advisor: "Lập, sửa & duyệt",
    technician: "Không xem đơn giá",
    cashier: "Xem & xuất Excel",
  },
  {
    module: "Lệnh sửa chữa & Phân công KTV",
    admin: "Lập lệnh & Giao KTV",
    advisor: "Lập lệnh & Giao KTV",
    technician: "Xem & Cập nhật tiến độ",
    cashier: "Không có",
  },
  {
    module: "Kiểm tra chất lượng (QC) & Bàn giao",
    admin: "Duyệt QC & Bàn giao",
    advisor: "Duyệt QC & Bàn giao",
    technician: "Không có",
    cashier: "Không có",
  },
  {
    module: "Thanh toán, Quỹ Thu–Chi & Công nợ",
    admin: "Toàn quyền",
    advisor: "Xem trạng thái hồ sơ",
    technician: "Không có",
    cashier: "Toàn quyền",
  },
  {
    module: "Khách hàng & Phương tiện",
    admin: "Thêm / Sửa / Xóa",
    advisor: "Thêm / Sửa / Xóa",
    technician: "Không có",
    cashier: "Chỉ xem tra cứu",
  },
  {
    module: "Danh mục Dịch vụ & Phụ tùng",
    admin: "Thêm / Sửa / Ngưng dùng",
    advisor: "Chỉ xem báo giá",
    technician: "Không có",
    cashier: "Chỉ xem đối chiếu",
  },
  {
    module: "Tài khoản & Phân quyền",
    admin: "Toàn quyền",
    advisor: "Không có",
    technician: "Không có",
    cashier: "Không có",
  },
];
