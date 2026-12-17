import { redirect } from "next/navigation";
import { WorkOrdersClient } from "@/components/work-orders/WorkOrdersClient";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import {
  listTechnicians,
  listWorkOrders,
} from "@/lib/repositories/work-orders-repo";

export const dynamic = "force-dynamic";

export default async function WorkOrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/work-orders");

  const [workOrders, technicians] = await Promise.all([
    listWorkOrders(),
    listTechnicians(),
  ]);

  return (
    <WorkOrdersClient
      initialWorkOrders={workOrders}
      technicians={technicians}
      canManage={hasPermission(user.role, "work_orders:manage")}
    />
  );
}
