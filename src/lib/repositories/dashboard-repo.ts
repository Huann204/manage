import { listAppointments } from "@/lib/repositories/appointments-repo";
import { listParts, listServices } from "@/lib/repositories/catalog-repo";
import { listCustomers } from "@/lib/repositories/customers-repo";
import { getFinanceOverview } from "@/lib/repositories/finance-repo";
import { listRepairOrders } from "@/lib/repositories/receptions-repo";
import { listVehicles } from "@/lib/repositories/vehicles-repo";
import { getDataMode } from "@/lib/supabase/config";
import type { FoundationStats } from "@/types/domain";

export async function getFoundationStats(): Promise<FoundationStats> {
  const [
    customers,
    vehicles,
    services,
    parts,
    appointments,
    repairOrders,
    finance,
  ] = await Promise.all([
    listCustomers(),
    listVehicles(),
    listServices(),
    listParts(),
    listAppointments(),
    listRepairOrders(),
    getFinanceOverview(),
  ]);

  const pendingAppointments = appointments.filter(
    (a) => a.status === "pending" || a.status === "confirmed"
  ).length;

  const activeRepairOrders = repairOrders.filter(
    (ro) => ro.status !== "delivered" && ro.status !== "cancelled"
  ).length;

  return {
    mode: getDataMode(),
    totalCustomers: customers.length,
    totalVehicles: vehicles.length,
    activeServices: services.filter((s) => s.is_active).length,
    totalServices: services.length,
    activeParts: parts.filter((p) => p.is_active).length,
    totalParts: parts.length,
    pendingAppointments,
    activeRepairOrders,
    cashBalance: finance.summary.cashBalance,
    totalDebt: finance.summary.totalDebt,
    recentVehicles: vehicles.slice(0, 6),
    recentRepairOrders: repairOrders.slice(0, 6),
  };
}
