import { NextResponse } from "next/server";
import { buildPaymentReceiptWorkbook } from "@/lib/excel/payment-export";
import { getPaymentReceiptForExport } from "@/lib/repositories/finance-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const bundle = await getPaymentReceiptForExport(id);

  if (!bundle) {
    return NextResponse.json(
      { error: "Không tìm thấy hồ sơ để xuất phiếu thanh toán." },
      { status: 404 }
    );
  }

  const bytes = await buildPaymentReceiptWorkbook(bundle);
  const safeCode = bundle.repairOrder.code.replace(/[^A-Za-z0-9_-]/g, "");

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="phieu-thanh-toan-${safeCode}.xlsx"`,
    },
  });
}
