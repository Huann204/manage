import { redirect } from "next/navigation";
import { ReceptionsClient } from "@/components/receptions/ReceptionsClient";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { listRepairOrders } from "@/lib/repositories/receptions-repo";
import { listVehicles } from "@/lib/repositories/vehicles-repo";

export const dynamic = "force-dynamic";

export default async function ReceptionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/receptions");

  const [orders, vehicles] = await Promise.all([
    listRepairOrders(),
    listVehicles(),
  ]);

  return (
    <ReceptionsClient
      initialOrders={orders}
      vehicles={vehicles}
      canManage={hasPermission(user.role, "receptions:manage")}
    />
  );
}
