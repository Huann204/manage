import { redirect } from "next/navigation";
import { VehiclesClient } from "@/components/vehicles/VehiclesClient";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { listCustomers } from "@/lib/repositories/customers-repo";
import { listRepairOrders } from "@/lib/repositories/receptions-repo";
import { listVehicles } from "@/lib/repositories/vehicles-repo";

export const dynamic = "force-dynamic";

export default async function VehiclesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/vehicles");

  const [vehicles, customers, repairOrders] = await Promise.all([
    listVehicles(),
    listCustomers(),
    listRepairOrders(),
  ]);

  const customerOptions = customers.map((c) => ({
    id: c.id,
    code: c.code,
    full_name: c.full_name,
    phone: c.phone,
  }));

  return (
    <VehiclesClient
      initialVehicles={vehicles}
      customers={customerOptions}
      repairOrders={repairOrders}
      canManage={hasPermission(user.role, "customers:manage")}
    />
  );
}
