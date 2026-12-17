import ExcelJS from "exceljs";
import type { PaymentReceiptExportBundle } from "@/lib/repositories/finance-repo";
import {
  PAYMENT_KIND_META,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
} from "@/types/domain";

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

function formatVnDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/**
 * Tạo file Excel (.xlsx) Phiếu Thanh Toán & Quyết Toán Sửa Chữa AutoCare DMS
 * Thể hiện đầy đủ hạng mục đã duyệt (Phần I Dịch vụ, Phần II Phụ tùng),
 * lịch sử các đợt đặt cọc / trả tiền (Phần III) và số tiền còn phải thu.
 */
export async function buildPaymentReceiptWorkbook(
  bundle: PaymentReceiptExportBundle
): Promise<Uint8Array> {
  const { repairOrder, customer, vehicle, approvedItems, payments } = bundle;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AutoCare DMS";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Phiếu Thanh Toán");
  sheet.columns = [
    { key: "stt", width: 7 },
    { key: "code", width: 13 },
    { key: "name", width: 38 },
    { key: "unit", width: 10 },
    { key: "qty", width: 10 },
    { key: "price", width: 16 },
    { key: "total", width: 18 },
    { key: "source", width: 20 },
  ];

  // Tiêu đề xưởng
  sheet.mergeCells(1, 1, 1, 8);
  const brandCell = sheet.getCell(1, 1);
  brandCell.value = "XƯỞNG SỬA CHỮA & BẢO DƯỠNG Ô TÔ AUTOCARE DMS";
  brandCell.font = {
    name: "Arial",
    size: 12,
    bold: true,
    color: { argb: "FF1D4ED8" },
  };
  brandCell.alignment = { vertical: "middle", horizontal: "center" };
  sheet.getRow(1).height = 22;

  sheet.mergeCells(2, 1, 2, 8);
  const titleCell = sheet.getCell(2, 1);
  titleCell.value = "PHIẾU THANH TOÁN & QUYẾT TOÁN DỊCH VỤ";
  titleCell.font = {
    name: "Arial",
    size: 15,
    bold: true,
    color: { argb: "FF0F172A" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "center" };
  sheet.getRow(2).height = 26;

  const totalAmount = Number(repairOrder.total_amount);
  const paidAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const remainingAmount = Math.max(0, totalAmount - paidAmount);
  const statusLabel = PAYMENT_STATUS_META[repairOrder.payment_status].label;

  sheet.mergeCells(3, 1, 3, 8);
  const metaCell = sheet.getCell(3, 1);
  metaCell.value = `Mã hồ sơ: ${repairOrder.code}${repairOrder.work_order_code ? ` • Lệnh sửa: ${repairOrder.work_order_code}` : ""} • Trạng thái: ${statusLabel} • Xuất lúc: ${formatVnDateTime(new Date().toISOString())}`;
  metaCell.font = {
    name: "Arial",
    size: 10,
    italic: true,
    color: { argb: "FF475569" },
  };
  metaCell.alignment = { vertical: "middle", horizontal: "center" };
  sheet.getRow(3).height = 20;

  // Khối thông tin Khách & Xe
  const infoRows: Array<[string, string, string, string]> = [
    [
      "Khách hàng:",
      `${customer.full_name} (${customer.code})`,
      "Biển số xe:",
      vehicle.license_plate,
    ],
    [
      "Số điện thoại:",
      customer.phone,
      "Hãng / Dòng xe:",
      `${vehicle.brand} ${vehicle.model}${vehicle.year ? ` (${vehicle.year})` : ""}`,
    ],
    [
      "Địa chỉ:",
      customer.address ?? "—",
      "Số km (ODO):",
      `${new Intl.NumberFormat("vi-VN").format(repairOrder.handover_odometer_km ?? repairOrder.odometer_km)} km`,
    ],
    [
      "Tiếp nhận lúc:",
      formatVnDateTime(repairOrder.received_at),
      "Bàn giao lúc:",
      repairOrder.delivered_at
        ? formatVnDateTime(repairOrder.delivered_at)
        : "Chưa bàn giao",
    ],
  ];

  infoRows.forEach(([l1, v1, l2, v2], idx) => {
    const rowIdx = 5 + idx;
    const row = sheet.getRow(rowIdx);
    row.height = 20;
    sheet.mergeCells(rowIdx, 2, rowIdx, 4);
    sheet.mergeCells(rowIdx, 6, rowIdx, 8);

    row.getCell(1).value = l1;
    row.getCell(2).value = v1;
    row.getCell(5).value = l2;
    row.getCell(6).value = v2;

    [1, 5].forEach((c) => {
      row.getCell(c).font = {
        name: "Arial",
        size: 10,
        bold: true,
        color: { argb: "FF334155" },
      };
    });
    [2, 6].forEach((c) => {
      row.getCell(c).font = {
        name: "Arial",
        size: 10,
        color: { argb: "FF0F172A" },
      };
    });
    for (let c = 1; c <= 8; c++) {
      row.getCell(c).border = BORDER_THIN;
      row.getCell(c).alignment = { vertical: "middle", horizontal: "left" };
    }
  });

  // Bảng chi tiết hạng mục đã duyệt thanh toán
  let cursor = 10;
  const headerRow = sheet.getRow(cursor);
  headerRow.values = [
    "STT",
    "Mã",
    "Tên dịch vụ / Phụ tùng đã duyệt",
    "ĐVT",
    "SL",
    "Đơn giá",
    "Thành tiền",
    "Nguồn báo giá",
  ];
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = {
      name: "Arial",
      size: 10,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E40AF" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };
    cell.border = BORDER_THIN;
  });
  cursor++;

  const serviceItems = approvedItems.filter((i) => i.item_type === "service");
  const partItems = approvedItems.filter((i) => i.item_type === "part");

  const writeSection = (
    sectionTitle: string,
    sectionItems: typeof approvedItems
  ) => {
    sheet.mergeCells(cursor, 1, cursor, 8);
    const secRow = sheet.getRow(cursor);
    secRow.height = 21;
    secRow.getCell(1).value = sectionTitle;
    secRow.getCell(1).font = {
      name: "Arial",
      size: 10,
      bold: true,
      color: { argb: "FF1E293B" },
    };
    secRow.getCell(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2E8F0" },
    };
    secRow.getCell(1).alignment = { vertical: "middle", horizontal: "left" };
    for (let c = 1; c <= 8; c++) secRow.getCell(c).border = BORDER_THIN;
    cursor++;

    if (sectionItems.length === 0) {
      sheet.mergeCells(cursor, 1, cursor, 8);
      const emptyRow = sheet.getRow(cursor);
      emptyRow.height = 20;
      emptyRow.getCell(1).value = "Không có hạng mục trong mục này.";
      emptyRow.getCell(1).font = {
        name: "Arial",
        size: 10,
        italic: true,
        color: { argb: "FF64748B" },
      };
      for (let c = 1; c <= 8; c++) emptyRow.getCell(c).border = BORDER_THIN;
      cursor++;
      return;
    }

    sectionItems.forEach((item, idx) => {
      const row = sheet.getRow(cursor);
      row.values = [
        idx + 1,
        item.item_code,
        item.item_name,
        item.unit,
        item.quantity,
        item.unit_price,
        item.line_total,
        `${item.quotation_code}${item.is_supplementary ? " (Bổ sung)" : ""}`,
      ];
      row.height = 22;
      row.eachCell((cell, colNum) => {
        cell.font = {
          name: "Arial",
          size: 10,
          bold: colNum === 7,
          color: { argb: "FF0F172A" },
        };
        cell.border = BORDER_THIN;
        cell.alignment = {
          vertical: "middle",
          horizontal:
            colNum === 1 || colNum === 2 || colNum === 4 || colNum === 5
              ? "center"
              : colNum === 6 || colNum === 7
                ? "right"
                : "left",
          wrapText: true,
        };
        if (colNum === 6 || colNum === 7) {
          cell.numFmt = '#,##0 "₫"';
        }
      });
      cursor++;
    });
  };

  writeSection("I. DỊCH VỤ & TIỀN CÔNG ĐÃ DUYỆT", serviceItems);
  writeSection("II. PHỤ TÙNG THAY THẾ ĐÃ DUYỆT", partItems);

  // Phần III: Lịch sử thanh toán
  cursor++;
  sheet.mergeCells(cursor, 1, cursor, 8);
  const payTitleRow = sheet.getRow(cursor);
  payTitleRow.height = 22;
  payTitleRow.getCell(1).value = "III. LỊCH SỬ CÁC ĐỢT ĐẶT CỌC & THANH TOÁN";
  payTitleRow.getCell(1).font = {
    name: "Arial",
    size: 10,
    bold: true,
    color: { argb: "FF1E293B" },
  };
  payTitleRow.getCell(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFDBEAFE" },
  };
  for (let c = 1; c <= 8; c++) payTitleRow.getCell(c).border = BORDER_THIN;
  cursor++;

  const payHeader = sheet.getRow(cursor);
  sheet.mergeCells(cursor, 3, cursor, 4);
  sheet.mergeCells(cursor, 5, cursor, 6);
  payHeader.getCell(1).value = "STT";
  payHeader.getCell(2).value = "Mã phiếu";
  payHeader.getCell(3).value = "Thời gian thu";
  payHeader.getCell(5).value = "Phân loại & Hình thức";
  payHeader.getCell(7).value = "Số tiền đã thu";
  payHeader.getCell(8).value = "Ghi chú";
  payHeader.height = 21;
  for (let c = 1; c <= 8; c++) {
    const cell = payHeader.getCell(c);
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF1E293B" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF1F5F9" },
    };
    cell.border = BORDER_THIN;
    cell.alignment = { vertical: "middle", horizontal: "center" };
  }
  cursor++;

  if (payments.length === 0) {
    sheet.mergeCells(cursor, 1, cursor, 8);
    const emptyPay = sheet.getRow(cursor);
    emptyPay.height = 20;
    emptyPay.getCell(1).value = "Chưa phát sinh khoản đặt cọc hoặc thanh toán nào.";
    emptyPay.getCell(1).font = {
      name: "Arial",
      size: 10,
      italic: true,
      color: { argb: "FF64748B" },
    };
    for (let c = 1; c <= 8; c++) emptyPay.getCell(c).border = BORDER_THIN;
    cursor++;
  } else {
    payments.forEach((p, idx) => {
      const row = sheet.getRow(cursor);
      row.height = 21;
      sheet.mergeCells(cursor, 3, cursor, 4);
      sheet.mergeCells(cursor, 5, cursor, 6);
      row.getCell(1).value = idx + 1;
      row.getCell(2).value = p.code;
      row.getCell(3).value = formatVnDateTime(p.payment_date);
      row.getCell(5).value = `${PAYMENT_KIND_META[p.payment_kind]} • ${PAYMENT_METHOD_META[p.payment_method]}`;
      row.getCell(7).value = p.amount;
      row.getCell(7).numFmt = '#,##0 "₫"';
      row.getCell(8).value = p.notes ?? "—";

      for (let c = 1; c <= 8; c++) {
        const cell = row.getCell(c);
        cell.font = {
          name: "Arial",
          size: 10,
          bold: c === 7,
          color: { argb: c === 7 ? "FF047857" : "FF0F172A" },
        };
        cell.border = BORDER_THIN;
        cell.alignment = {
          vertical: "middle",
          horizontal:
            c === 1 || c === 2 ? "center" : c === 7 ? "right" : "left",
          wrapText: true,
        };
      }
      cursor++;
    });
  }

  // Tổng hợp thanh toán
  cursor++;
  const summaryRows: Array<[string, number, string]> = [
    ["TỔNG TIỀN PHẢI THANH TOÁN (ĐÃ DUYỆT):", totalAmount, "FF0F172A"],
    ["TỔNG SỐ TIỀN KHÁCH ĐÃ THANH TOÁN:", paidAmount, "FF047857"],
    [
      "SỐ TIỀN CÒN PHẢI THU (CÔNG NỢ):",
      remainingAmount,
      remainingAmount > 0 ? "FFB91C1C" : "FF047857",
    ],
  ];

  summaryRows.forEach(([label, amount, argb]) => {
    const row = sheet.getRow(cursor);
    row.height = 23;
    sheet.mergeCells(cursor, 1, cursor, 6);
    sheet.mergeCells(cursor, 7, cursor, 8);
    row.getCell(1).value = label;
    row.getCell(1).font = {
      name: "Arial",
      size: 10,
      bold: true,
      color: { argb },
    };
    row.getCell(1).alignment = { vertical: "middle", horizontal: "right" };
    row.getCell(7).value = amount;
    row.getCell(7).numFmt = '#,##0 "₫"';
    row.getCell(7).font = {
      name: "Arial",
      size: 11,
      bold: true,
      color: { argb },
    };
    row.getCell(7).alignment = { vertical: "middle", horizontal: "right" };
    for (let c = 1; c <= 8; c++) row.getCell(c).border = BORDER_THIN;
    cursor++;
  });

  cursor += 2;
  const sigRow = sheet.getRow(cursor);
  sheet.mergeCells(cursor, 1, cursor, 3);
  sheet.mergeCells(cursor, 4, cursor, 5);
  sheet.mergeCells(cursor, 6, cursor, 8);
  sigRow.getCell(1).value = "KHÁCH HÀNG\n(Ký, ghi rõ họ tên)";
  sigRow.getCell(4).value = "THU NGÂN / KẾ TOÁN\n(Ký, ghi rõ họ tên)";
  sigRow.getCell(6).value = "CỐ VẤN DỊCH VỤ\n(Ký, ghi rõ họ tên)";
  [1, 4, 6].forEach((c) => {
    sigRow.getCell(c).font = { name: "Arial", size: 10, bold: true };
    sigRow.getCell(c).alignment = {
      vertical: "top",
      horizontal: "center",
      wrapText: true,
    };
  });
  sigRow.height = 36;

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer as ArrayBuffer);
}
