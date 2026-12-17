import { WorkOrdersClient } from "@/components/work-orders/WorkOrdersClient";
import {
  listTechnicians,
  listWorkOrders,
} from "@/lib/repositories/work-orders-repo";

export const dynamic = "force-dynamic";

export default async function WorkOrdersPage() {
  const [workOrders, technicians] = await Promise.all([
    listWorkOrders(),
    listTechnicians(),
  ]);

  return (
    <WorkOrdersClient
      initialWorkOrders={workOrders}
      technicians={technicians}
    />
  );
}
