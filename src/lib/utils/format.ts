export { cn } from "@/lib/utils";

export function formatCurrency(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))} ₫`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("vi-VN").format(value);
}

/**
 * Chuẩn hóa biển số về dạng viết hoa liền (không khoảng trắng, dấu chấm, gạch ngang)
 * để tìm kiếm & kiểm tra trùng lặp chính xác.
 * Ví dụ: "30k - 123.45" -> "30K12345"
 */
export function normalizeLicensePlate(plate: string): string {
  return plate.replace(/[\s\-._]/g, "").toUpperCase();
}

/**
 * Chuẩn hóa hiển thị biển số gọn gàng (giữ nguyên cấu trúc nếu đã nhập chuẩn, hoặc tự viết hoa).
 */
export function formatLicensePlateDisplay(plate: string): string {
  const cleaned = plate.trim().replace(/\s+/g, " ").toUpperCase();
  const norm = normalizeLicensePlate(cleaned);

  // Định dạng tự động biển 5 số phổ biến: 30K12345 -> 30K-123.45
  const match5 = norm.match(/^(\d{2}[A-Z]{1,2})(\d{3})(\d{2})$/);
  if (match5) {
    return `${match5[1]}-${match5[2]}.${match5[3]}`;
  }

  // Định dạng biển 4 số: 29A1234 -> 29A-1234
  const match4 = norm.match(/^(\d{2}[A-Z]{1,2})(\d{4})$/);
  if (match4) {
    return `${match4[1]}-${match4[2]}`;
  }

  return cleaned;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s.\-()]/g, "").trim();
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
