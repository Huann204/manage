import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Appointment,
  Customer,
  FoundationStats,
  InspectionItem,
  RepairOrder,
  RepairOrderWithRelations,
  Vehicle,
  VehicleWithCustomer,
} from "@/types/domain";

export async function getFoundationStats(): Promise<FoundationStats> {
  const supabase = await createSupabaseServerClient();
  const [cRes, vRes, sRes, pRes, aRes, roRes, inspRes, payRes, cfRes] =
    await Promise.all([
      supabase.from("customers").select("id, code, full_name, phone"),
      supabase
        .from("vehicles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("service_catalog").select("is_active"),
      supabase.from("part_catalog").select("is_active"),
      supabase.from("appointments").select("id, code, scheduled_at, status"),
      supabase
        .from("repair_orders")
        .select("*")
        .order("received_at", { ascending: false }),
      supabase.from("inspection_items").select("repair_order_id"),
      supabase.from("payments").select("repair_order_id, amount"),
      supabase.from("cashflow_transactions").select("tx_type, amount"),
    ]);

  if (cRes.error) throw new Error(cRes.error.message);
  if (vRes.error) throw new Error(vRes.error.message);
  if (sRes.error) throw new Error(sRes.error.message);
  if (pRes.error) throw new Error(pRes.error.message);
  if (aRes.error) throw new Error(aRes.error.message);
  if (roRes.error) throw new Error(roRes.error.message);
  if (inspRes.error) throw new Error(inspRes.error.message);
  if (payRes.error) throw new Error(payRes.error.message);
  if (cfRes.error) throw new Error(cfRes.error.message);

  const customers = (cRes.data ?? []) as Pick<
    Customer,
    "id" | "code" | "full_name" | "phone"
  >[];
  const vehicles = (vRes.data ?? []) as Vehicle[];
  const services = (sRes.data ?? []) as { is_active: boolean }[];
  const parts = (pRes.data ?? []) as { is_active: boolean }[];
  const appointments = (aRes.data ?? []) as Pick<
    Appointment,
    "id" | "code" | "scheduled_at" | "status"
  >[];
  const repairOrders = (roRes.data ?? []) as RepairOrder[];
  const inspItems = (inspRes.data ?? []) as Pick<
    InspectionItem,
    "repair_order_id"
  >[];
  const payments = (payRes.data ?? []) as {
    repair_order_id: string;
    amount: number;
  }[];
  const cashflows = (cfRes.data ?? []) as {
    tx_type: "income" | "expense";
    amount: number;
  }[];

  const cMap = new Map(customers.map((c) => [c.id, c]));
  const vMap = new Map(vehicles.map((v) => [v.id, v]));
  const aMap = new Map(appointments.map((a) => [a.id, a]));

  const inspCount = new Map<string, number>();
  for (const item of inspItems) {
    inspCount.set(
      item.repair_order_id,
      (inspCount.get(item.repair_order_id) ?? 0) + 1
    );
  }

  const paidByOrder = new Map<string, number>();
  for (const p of payments) {
    paidByOrder.set(
      p.repair_order_id,
      (paidByOrder.get(p.repair_order_id) ?? 0) + Number(p.amount)
    );
  }

  let totalIncome = 0;
  let totalExpense = 0;
  for (const tx of cashflows) {
    const amt = Number(tx.amount);
    if (tx.tx_type === "income") totalIncome += amt;
    else totalExpense += amt;
  }

  let totalDebt = 0;
  let activeRepairOrders = 0;
  for (const ro of repairOrders) {
    if (ro.status !== "delivered" && ro.status !== "cancelled") {
      activeRepairOrders += 1;
    }
    if (ro.status === "cancelled") continue;

    const totalAmount = Number(ro.total_amount);
    const paidAmount = paidByOrder.has(ro.id)
      ? (paidByOrder.get(ro.id) ?? 0)
      : Number(ro.paid_amount);
    if (totalAmount > 0 || paidAmount > 0) {
      totalDebt += Math.max(0, totalAmount - paidAmount);
    }
  }

  const pendingAppointments = appointments.filter(
    (a) => a.status === "pending" || a.status === "confirmed"
  ).length;

  const recentVehicles: VehicleWithCustomer[] = vehicles
    .slice(0, 6)
    .map((v) => {
      const cust = cMap.get(v.customer_id);
      return {
        ...v,
        customer: cust ?? {
          id: v.customer_id,
          code: "N/A",
          full_name: "Khách không xác định",
          phone: "",
        },
      };
    });

  const recentRepairOrders: RepairOrderWithRelations[] = repairOrders
    .slice(0, 6)
    .map((ro) => {
      const cust = cMap.get(ro.customer_id);
      const veh = vMap.get(ro.vehicle_id);
      const appt = ro.appointment_id ? aMap.get(ro.appointment_id) : undefined;

      return {
        ...ro,
        total_amount: Number(ro.total_amount),
        paid_amount: Number(ro.paid_amount),
        work_order_code: ro.work_order_code ?? null,
        work_order_created_at: ro.work_order_created_at ?? null,
        handover_receiver_name: ro.handover_receiver_name ?? null,
        handover_odometer_km:
          ro.handover_odometer_km !== null &&
          ro.handover_odometer_km !== undefined
            ? Number(ro.handover_odometer_km)
            : null,
        handover_notes: ro.handover_notes ?? null,
        customer: cust ?? {
          id: ro.customer_id,
          code: "N/A",
          full_name: "Khách không xác định",
          phone: "",
        },
        vehicle: veh
          ? {
              id: veh.id,
              license_plate: veh.license_plate,
              brand: veh.brand,
              model: veh.model,
              year: veh.year,
              color: veh.color,
            }
          : {
              id: ro.vehicle_id,
              license_plate: "N/A",
              brand: "",
              model: "",
              year: null,
              color: null,
            },
        appointment: appt
          ? {
              id: appt.id,
              code: appt.code,
              scheduled_at: appt.scheduled_at,
            }
          : null,
        inspection_count: inspCount.get(ro.id) ?? 0,
      };
    });

  return {
    totalCustomers: customers.length,
    totalVehicles: vehicles.length,
    activeServices: services.filter((s) => s.is_active).length,
    totalServices: services.length,
    activeParts: parts.filter((p) => p.is_active).length,
    totalParts: parts.length,
    pendingAppointments,
    activeRepairOrders,
    cashBalance: totalIncome - totalExpense,
    totalDebt,
    recentVehicles,
    recentRepairOrders,
  };
}
