import { NextResponse } from "next/server";
import { buildQuotationWorkbook } from "@/lib/excel/quotation-export";
import { getQuotationForExport } from "@/lib/repositories/quotations-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const bundle = await getQuotationForExport(id);

  if (!bundle) {
    return NextResponse.json(
      { error: "Không tìm thấy phiếu báo giá." },
      { status: 404 }
    );
  }

  const bytes = await buildQuotationWorkbook(bundle);
  const safeCode = bundle.quotation.code.replace(/[^A-Za-z0-9_-]/g, "");

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="phieu-bao-gia-${safeCode}.xlsx"`,
    },
  });
}
