import { QuotationsClient } from "@/components/quotations/QuotationsClient";
import { listQuotations } from "@/lib/repositories/quotations-repo";
import { listRepairOrders } from "@/lib/repositories/receptions-repo";

export const dynamic = "force-dynamic";

export default async function QuotationsPage() {
  const [quotations, repairOrders] = await Promise.all([
    listQuotations(),
    listRepairOrders(),
  ]);

  return (
    <QuotationsClient
      initialQuotations={quotations}
      repairOrders={repairOrders}
    />
  );
}
