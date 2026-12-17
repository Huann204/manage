import ExcelJS from "exceljs";
import type { QuotationExportBundle } from "@/lib/repositories/quotations-repo";
import { APPROVAL_STATUS_META } from "@/types/domain";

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
 * Tạo file Excel (.xlsx) Phiếu Báo Giá chuẩn biểu mẫu Gara AutoCare DMS
 * Tách phần I (Dịch vụ & Tiền công) và phần II (Phụ tùng thay thế),
 * thể hiện rõ trạng thái duyệt từng dòng và tổng tiền khách đồng ý.
 */
export async function buildQuotationWorkbook(
  bundle: QuotationExportBundle
): Promise<Uint8Array> {
  const { quotation, repairOrder, customer, vehicle } = bundle;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "AutoCare DMS";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Phiếu Báo Giá");
  sheet.columns = [
    { key: "stt", width: 7 },
    { key: "code", width: 13 },
    { key: "name", width: 38 },
    { key: "unit", width: 10 },
    { key: "qty", width: 10 },
    { key: "price", width: 16 },
    { key: "total", width: 18 },
    { key: "status", width: 22 },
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
  titleCell.value = quotation.is_supplementary
    ? "PHIẾU BÁO GIÁ BỔ SUNG PHÁT SINH"
    : "PHIẾU BÁO GIÁ SỬA CHỮA & BẢO DƯỠNG";
  titleCell.font = {
    name: "Arial",
    size: 15,
    bold: true,
    color: { argb: "FF0F172A" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "center" };
  sheet.getRow(2).height = 26;

  sheet.mergeCells(3, 1, 3, 8);
  const metaCell = sheet.getCell(3, 1);
  metaCell.value = `Số báo giá: ${quotation.code} (Đợt ${quotation.version_number}) • Mã hồ sơ: ${repairOrder.code} • Ngày lập: ${formatVnDateTime(quotation.created_at)}`;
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
      `${new Intl.NumberFormat("vi-VN").format(repairOrder.odometer_km)} km`,
    ],
    ["Nội dung báo giá:", quotation.title, "Ghi chú:", quotation.notes ?? "—"],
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

  // Bảng chi tiết hạng mục
  let cursor = 10;
  const headerRow = sheet.getRow(cursor);
  headerRow.values = [
    "STT",
    "Mã",
    "Tên dịch vụ / Phụ tùng",
    "ĐVT",
    "SL",
    "Đơn giá",
    "Thành tiền",
    "Trạng thái duyệt",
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

  const serviceItems = quotation.items.filter((i) => i.item_type === "service");
  const partItems = quotation.items.filter((i) => i.item_type === "part");

  const writeSection = (
    sectionTitle: string,
    sectionItems: typeof quotation.items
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
      const statusLabel = APPROVAL_STATUS_META[item.approval_status].label;
      const statusText = item.approval_note
        ? `${statusLabel} (${item.approval_note})`
        : statusLabel;

      row.values = [
        idx + 1,
        item.item_code,
        item.item_name,
        item.unit,
        item.quantity,
        item.unit_price,
        item.line_total,
        statusText,
      ];
      row.height = 22;
      row.eachCell((cell, colNum) => {
        cell.font = {
          name: "Arial",
          size: 10,
          color: {
            argb:
              item.approval_status === "rejected" ? "FF94A3B8" : "FF0F172A",
          },
          strike: item.approval_status === "rejected",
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
          if (colNum === 7) {
            cell.font = {
              name: "Arial",
              size: 10,
              bold: item.approval_status === "approved",
              strike: item.approval_status === "rejected",
              color: {
                argb:
                  item.approval_status === "rejected"
                    ? "FF94A3B8"
                    : "FF0F172A",
              },
            };
          }
        }
      });
      cursor++;
    });
  };

  writeSection("I. DỊCH VỤ & TIỀN CÔNG", serviceItems);
  writeSection("II. PHỤ TÙNG THAY THẾ", partItems);

  cursor++;
  const totalNonApproved = quotation.total_quoted - quotation.total_approved;
  const summaryRows: Array<[string, number, string]> = [
    ["Tổng giá trị đề xuất báo giá:", quotation.total_quoted, "FF0F172A"],
    [
      "Khách từ chối / Chờ duyệt:",
      totalNonApproved > 0 ? totalNonApproved : 0,
      "FF64748B",
    ],
    ["TỔNG TIỀN KHÁCH ĐỒNG Ý THỰC HIỆN:", quotation.total_approved, "FF1D4ED8"],
  ];

  summaryRows.forEach(([label, amount, argb]) => {
    const row = sheet.getRow(cursor);
    row.height = 22;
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
  sheet.mergeCells(cursor, 1, cursor, 4);
  sheet.mergeCells(cursor, 5, cursor, 8);
  sigRow.getCell(1).value = "KHÁCH HÀNG XÁC NHẬN\n(Ký, ghi rõ họ tên)";
  sigRow.getCell(5).value = "CỐ VẤN DỊCH VỤ\n(Ký, ghi rõ họ tên)";
  [1, 5].forEach((c) => {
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
