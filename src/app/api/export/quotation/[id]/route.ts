import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { buildQuotationWorkbook } from "@/lib/excel/quotation-export";
import { getQuotationForExport } from "@/lib/repositories/quotations-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Chưa đăng nhập hoặc phiên làm việc đã hết hạn." },
      { status: 401 }
    );
  }
  if (!hasPermission(user.role, "quotations:view")) {
    return NextResponse.json(
      { error: "Bạn không có quyền xuất phiếu báo giá." },
      { status: 403 }
    );
  }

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
