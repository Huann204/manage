import { FinanceClient } from "@/components/finance/FinanceClient";
import { getFinanceOverview } from "@/lib/repositories/finance-repo";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  const overview = await getFinanceOverview();

  return (
    <FinanceClient
      summary={overview.summary}
      transactions={overview.transactions}
      orderDebts={overview.orderDebts}
      customerDebts={overview.customerDebts}
    />
  );
}
