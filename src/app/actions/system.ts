"use server";

import { revalidatePath } from "next/cache";
import { resetLocalStore } from "@/lib/db/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { ActionResult } from "@/types/domain";

export async function resetDemoDataAction(): Promise<ActionResult<null>> {
  if (isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Chức năng khôi phục dữ liệu mẫu chỉ khả dụng khi chạy ở Chế độ Demo cục bộ.",
    };
  }

  await resetLocalStore();
  revalidatePath("/");
  revalidatePath("/appointments");
  revalidatePath("/receptions");
  revalidatePath("/quotations");
  revalidatePath("/customers");
  revalidatePath("/vehicles");
  revalidatePath("/catalog/services");
  revalidatePath("/catalog/parts");

  return {
    ok: true,
    data: null,
    message: "Đã khôi phục toàn bộ dữ liệu mẫu ban đầu.",
  };
}
