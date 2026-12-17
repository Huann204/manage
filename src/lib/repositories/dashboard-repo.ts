import { listCustomers } from "@/lib/repositories/customers-repo";
import { listParts, listServices } from "@/lib/repositories/catalog-repo";
import { listVehicles } from "@/lib/repositories/vehicles-repo";
import { getDataMode } from "@/lib/supabase/config";
import type { FoundationStats } from "@/types/domain";

export async function getFoundationStats(): Promise<FoundationStats> {
  const [customers, vehicles, services, parts] = await Promise.all([
    listCustomers(),
    listVehicles(),
    listServices(),
    listParts(),
  ]);

  return {
    mode: getDataMode(),
    totalCustomers: customers.length,
    totalVehicles: vehicles.length,
    activeServices: services.filter((s) => s.is_active).length,
    totalServices: services.length,
    activeParts: parts.filter((p) => p.is_active).length,
    totalParts: parts.length,
    recentVehicles: vehicles.slice(0, 6),
  };
}
