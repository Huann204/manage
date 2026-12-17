import { redirect } from "next/navigation";
import { QuotationsClient } from "@/components/quotations/QuotationsClient";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { listQuotations } from "@/lib/repositories/quotations-repo";
import { listRepairOrders } from "@/lib/repositories/receptions-repo";

export const dynamic = "force-dynamic";

export default async function QuotationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/quotations");

  const [quotations, repairOrders] = await Promise.all([
    listQuotations(),
    listRepairOrders(),
  ]);

  return (
    <QuotationsClient
      initialQuotations={quotations}
      repairOrders={repairOrders}
      canManage={hasPermission(user.role, "quotations:manage")}
    />
  );
}
