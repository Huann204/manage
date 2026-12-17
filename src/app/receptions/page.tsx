import { ReceptionsClient } from "@/components/receptions/ReceptionsClient";
import { listRepairOrders } from "@/lib/repositories/receptions-repo";
import { listVehicles } from "@/lib/repositories/vehicles-repo";

export const dynamic = "force-dynamic";

export default async function ReceptionsPage() {
  const [orders, vehicles] = await Promise.all([
    listRepairOrders(),
    listVehicles(),
  ]);

  return <ReceptionsClient initialOrders={orders} vehicles={vehicles} />;
}
