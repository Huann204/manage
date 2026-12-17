import { randomUUID } from "node:crypto";
import { readLocalStore, writeLocalStore } from "@/lib/db/local-store";
import { listPaymentsByRepairOrder } from "@/lib/repositories/finance-repo";
import { listQuotationsByRepairOrder } from "@/lib/repositories/quotations-repo";
import { listWorkOrderTasksByRepairOrder } from "@/lib/repositories/work-orders-repo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeLicensePlate } from "@/lib/utils/format";
import type {
  InspectionItemInput,
  ReceptionInput,
} from "@/lib/validations/workshop";
import type {
  Appointment,
  Customer,
  InspectionItem,
  InspectionItemWithCatalog,
  PartCatalogItem,
  RepairOrder,
  RepairOrderDetail,
  RepairOrderStatus,
  RepairOrderWithRelations,
  ServiceCatalogItem,
  Vehicle,
} from "@/types/domain";

export interface RepairOrderFilterParams {
  search?: string;
  status?: RepairOrderStatus | "ALL";
}

function generateNextRepairOrderCode(existing: RepairOrder[]): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prefix = `HS-${ym}-`;
  let maxSeq = 0;
  for (const item of existing) {
    if (item.code.startsWith(prefix)) {
      const n = Number(item.code.slice(prefix.length));
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

function joinRepairOrders(
  orders: RepairOrder[],
  customers: Customer[],
  vehicles: Vehicle[],
  appointments: Appointment[],
  inspectionItems: InspectionItem[],
  filters?: RepairOrderFilterParams
): RepairOrderWithRelations[] {
  const cMap = new Map(customers.map((c) => [c.id, c]));
  const vMap = new Map(vehicles.map((v) => [v.id, v]));
  const aMap = new Map(appointments.map((a) => [a.id, a]));
  const inspCount = new Map<string, number>();
  for (const item of inspectionItems) {
    inspCount.set(
      item.repair_order_id,
      (inspCount.get(item.repair_order_id) ?? 0) + 1
    );
  }

  const joined: RepairOrderWithRelations[] = orders.map((ro) => {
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
        ro.handover_odometer_km !== null && ro.handover_odometer_km !== undefined
          ? Number(ro.handover_odometer_km)
          : null,
      handover_notes: ro.handover_notes ?? null,
      customer: cust
        ? {
            id: cust.id,
            code: cust.code,
            full_name: cust.full_name,
            phone: cust.phone,
          }
        : {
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

  const q = filters?.search?.trim().toLowerCase();
  const qPlate = q ? normalizeLicensePlate(q) : "";
  const statusFilter = filters?.status ?? "ALL";

  return joined
    .filter((ro) => {
      if (statusFilter !== "ALL" && ro.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ro.code.toLowerCase().includes(q) ||
        ro.customer_request.toLowerCase().includes(q) ||
        ro.customer.full_name.toLowerCase().includes(q) ||
        ro.customer.phone.includes(q) ||
        ro.vehicle.license_plate.toLowerCase().includes(q) ||
        (qPlate.length >= 2 &&
          normalizeLicensePlate(ro.vehicle.license_plate).includes(qPlate)) ||
        `${ro.vehicle.brand} ${ro.vehicle.model}`.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.received_at.localeCompare(a.received_at));
}

export async function listRepairOrders(
  filters?: RepairOrderFilterParams
): Promise<RepairOrderWithRelations[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return joinRepairOrders(
      store.repairOrders,
      store.customers,
      store.vehicles,
      store.appointments,
      store.inspectionItems,
      filters
    );
  }

  const supabase = await createSupabaseServerClient();
  const [
    { data: orders, error: rErr },
    { data: customers, error: cErr },
    { data: vehicles, error: vErr },
    { data: appointments, error: aErr },
    { data: inspItems, error: iErr },
  ] = await Promise.all([
    supabase
      .from("repair_orders")
      .select("*")
      .order("received_at", { ascending: false }),
    supabase.from("customers").select("*"),
    supabase.from("vehicles").select("*"),
    supabase.from("appointments").select("id, code, scheduled_at"),
    supabase.from("inspection_items").select("id, repair_order_id"),
  ]);

  if (rErr) throw new Error(rErr.message);
  if (cErr) throw new Error(cErr.message);
  if (vErr) throw new Error(vErr.message);
  if (aErr) throw new Error(aErr.message);
  if (iErr) throw new Error(iErr.message);

  return joinRepairOrders(
    (orders ?? []) as RepairOrder[],
    (customers ?? []) as Customer[],
    (vehicles ?? []) as Vehicle[],
    (appointments ?? []) as Appointment[],
    (inspItems ?? []) as InspectionItem[],
    filters
  );
}

export async function listRepairOrdersByCustomer(
  customerId: string
): Promise<RepairOrderWithRelations[]> {
  const all = await listRepairOrders();
  return all.filter((ro) => ro.customer_id === customerId);
}

export async function listRepairOrdersByVehicle(
  vehicleId: string
): Promise<RepairOrderWithRelations[]> {
  const all = await listRepairOrders();
  return all.filter((ro) => ro.vehicle_id === vehicleId);
}

export async function getRepairOrderDetail(
  id: string
): Promise<RepairOrderDetail | null> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const ro = store.repairOrders.find((r) => r.id === id);
    if (!ro) return null;

    const list = joinRepairOrders(
      [ro],
      store.customers,
      store.vehicles,
      store.appointments,
      store.inspectionItems
    );
    const base = list[0];
    if (!base) return null;

    const svcMap = new Map(store.services.map((s) => [s.id, s]));
    const partMap = new Map(store.parts.map((p) => [p.id, p]));

    const items: InspectionItemWithCatalog[] = store.inspectionItems
      .filter((item) => item.repair_order_id === id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((item) => {
        const svc = item.suggested_service_id
          ? svcMap.get(item.suggested_service_id)
          : undefined;
        const part = item.suggested_part_id
          ? partMap.get(item.suggested_part_id)
          : undefined;

        return {
          ...item,
          suggested_service: svc
            ? {
                id: svc.id,
                service_code: svc.service_code,
                name: svc.name,
                standard_price: svc.standard_price,
              }
            : null,
          suggested_part: part
            ? {
                id: part.id,
                part_code: part.part_code,
                name: part.name,
                unit: part.unit,
                reference_price: part.reference_price,
              }
            : null,
        };
      });

    const [quotations, workOrderTasks, payments] = await Promise.all([
      listQuotationsByRepairOrder(id),
      listWorkOrderTasksByRepairOrder(id),
      listPaymentsByRepairOrder(id),
    ]);

    return {
      ...base,
      inspection_items: items,
      quotations,
      work_order_tasks: workOrderTasks,
      payments,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: ro, error: rErr } = await supabase
    .from("repair_orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (rErr) throw new Error(rErr.message);
  if (!ro) return null;

  const [
    { data: customer, error: cErr },
    { data: vehicle, error: vErr },
    { data: appointment, error: aErr },
    { data: inspItems, error: iErr },
    { data: services, error: sErr },
    { data: parts, error: pErr },
  ] = await Promise.all([
    supabase.from("customers").select("*").eq("id", ro.customer_id).single(),
    supabase.from("vehicles").select("*").eq("id", ro.vehicle_id).single(),
    ro.appointment_id
      ? supabase
          .from("appointments")
          .select("*")
          .eq("id", ro.appointment_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("inspection_items")
      .select("*")
      .eq("repair_order_id", id)
      .order("created_at", { ascending: true }),
    supabase.from("service_catalog").select("*"),
    supabase.from("part_catalog").select("*"),
  ]);

  if (cErr) throw new Error(cErr.message);
  if (vErr) throw new Error(vErr.message);
  if (aErr) throw new Error(aErr.message);
  if (iErr) throw new Error(iErr.message);
  if (sErr) throw new Error(sErr.message);
  if (pErr) throw new Error(pErr.message);

  const list = joinRepairOrders(
    [ro as RepairOrder],
    customer ? [customer as Customer] : [],
    vehicle ? [vehicle as Vehicle] : [],
    appointment ? [appointment as Appointment] : [],
    (inspItems ?? []) as InspectionItem[]
  );

  const svcMap = new Map(
    ((services ?? []) as ServiceCatalogItem[]).map((s) => [s.id, s])
  );
  const partMap = new Map(
    ((parts ?? []) as PartCatalogItem[]).map((p) => [p.id, p])
  );

  const enrichedItems: InspectionItemWithCatalog[] = (
    (inspItems ?? []) as InspectionItem[]
  ).map((item) => {
    const svc = item.suggested_service_id
      ? svcMap.get(item.suggested_service_id)
      : undefined;
    const part = item.suggested_part_id
      ? partMap.get(item.suggested_part_id)
      : undefined;

    return {
      ...item,
      suggested_service: svc
        ? {
            id: svc.id,
            service_code: svc.service_code,
            name: svc.name,
            standard_price: Number(svc.standard_price),
          }
        : null,
      suggested_part: part
        ? {
            id: part.id,
            part_code: part.part_code,
            name: part.name,
            unit: part.unit,
            reference_price: Number(part.reference_price),
          }
        : null,
    };
  });

  const [quotations, workOrderTasks, payments] = await Promise.all([
    listQuotationsByRepairOrder(id),
    listWorkOrderTasksByRepairOrder(id),
    listPaymentsByRepairOrder(id),
  ]);

  return {
    ...list[0],
    inspection_items: enrichedItems,
    quotations,
    work_order_tasks: workOrderTasks,
    payments,
  };
}

export async function createRepairOrder(
  input: ReceptionInput
): Promise<RepairOrder> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const vIdx = store.vehicles.findIndex((v) => v.id === input.vehicle_id);
    if (vIdx === -1) {
      throw new Error("Không tìm thấy phương tiện đã chọn.");
    }
    const vehicle = store.vehicles[vIdx];

    if (input.appointment_id) {
      const aIdx = store.appointments.findIndex(
        (a) => a.id === input.appointment_id
      );
      if (aIdx === -1) throw new Error("Không tìm thấy lịch hẹn liên kết.");
      if (store.appointments[aIdx].status === "checked_in") {
        throw new Error("Lịch hẹn này đã được mở phiếu tiếp nhận trước đó.");
      }
      if (store.appointments[aIdx].status === "cancelled") {
        throw new Error("Không thể tiếp nhận từ lịch hẹn đã hủy.");
      }
      store.appointments[aIdx] = {
        ...store.appointments[aIdx],
        status: "checked_in",
        updated_at: new Date().toISOString(),
      };
    }

    const now = new Date().toISOString();
    const created: RepairOrder = {
      id: randomUUID(),
      code: generateNextRepairOrderCode(store.repairOrders),
      appointment_id: input.appointment_id ?? null,
      customer_id: vehicle.customer_id,
      vehicle_id: vehicle.id,
      received_at: now,
      odometer_km: input.odometer_km,
      fuel_level: input.fuel_level,
      customer_request: input.customer_request,
      initial_condition: input.initial_condition,
      status: "received",
      payment_status: "unpaid",
      total_amount: 0,
      paid_amount: 0,
      delivered_at: null,
      work_order_code: null,
      work_order_created_at: null,
      handover_receiver_name: null,
      handover_odometer_km: null,
      handover_notes: null,
      notes: input.notes ?? null,
      created_at: now,
      updated_at: now,
    };

    if (
      vehicle.last_odometer_km === null ||
      input.odometer_km > vehicle.last_odometer_km
    ) {
      store.vehicles[vIdx] = {
        ...vehicle,
        last_odometer_km: input.odometer_km,
        updated_at: now,
      };
    }

    store.repairOrders.unshift(created);
    await writeLocalStore(store);
    return created;
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: vehicle, error: vErr }, { data: existingOrders, error: oErr }] =
    await Promise.all([
      supabase
        .from("vehicles")
        .select("id, customer_id, last_odometer_km")
        .eq("id", input.vehicle_id)
        .single(),
      supabase.from("repair_orders").select("code"),
    ]);

  if (vErr || !vehicle) {
    throw new Error("Không tìm thấy phương tiện đã chọn.");
  }
  if (oErr) throw new Error(oErr.message);

  if (input.appointment_id) {
    const { data: appt, error: aErr } = await supabase
      .from("appointments")
      .select("id, status")
      .eq("id", input.appointment_id)
      .single();

    if (aErr || !appt) throw new Error("Không tìm thấy lịch hẹn liên kết.");
    if (appt.status === "checked_in") {
      throw new Error("Lịch hẹn này đã được mở phiếu tiếp nhận trước đó.");
    }
    if (appt.status === "cancelled") {
      throw new Error("Không thể tiếp nhận từ lịch hẹn đã hủy.");
    }
  }

  const code = generateNextRepairOrderCode(
    (existingOrders ?? []) as RepairOrder[]
  );
  const { data: created, error: insErr } = await supabase
    .from("repair_orders")
    .insert({
      code,
      appointment_id: input.appointment_id ?? null,
      customer_id: vehicle.customer_id,
      vehicle_id: vehicle.id,
      odometer_km: input.odometer_km,
      fuel_level: input.fuel_level,
      customer_request: input.customer_request,
      initial_condition: input.initial_condition,
      status: "received",
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (insErr) throw new Error(insErr.message);

  if (input.appointment_id) {
    await supabase
      .from("appointments")
      .update({ status: "checked_in" })
      .eq("id", input.appointment_id);
  }

  if (
    vehicle.last_odometer_km === null ||
    input.odometer_km > Number(vehicle.last_odometer_km)
  ) {
    await supabase
      .from("vehicles")
      .update({ last_odometer_km: input.odometer_km })
      .eq("id", vehicle.id);
  }

  return created as RepairOrder;
}

export async function updateRepairOrderStatus(
  id: string,
  nextStatus: Extract<RepairOrderStatus, "received" | "inspecting" | "cancelled">
): Promise<RepairOrder> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.repairOrders.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error("Không tìm thấy hồ sơ lượt xe.");

    store.repairOrders[idx] = {
      ...store.repairOrders[idx],
      status: nextStatus,
      updated_at: new Date().toISOString(),
    };
    await writeLocalStore(store);
    return store.repairOrders[idx];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("repair_orders")
    .update({ status: nextStatus })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as RepairOrder;
}

export async function addInspectionItem(
  repairOrderId: string,
  input: InspectionItemInput
): Promise<InspectionItem> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const roIdx = store.repairOrders.findIndex((r) => r.id === repairOrderId);
    if (roIdx === -1) {
      throw new Error("Không tìm thấy hồ sơ lượt xe để ghi kết quả kiểm tra.");
    }

    const now = new Date().toISOString();
    const created: InspectionItem = {
      id: randomUUID(),
      repair_order_id: repairOrderId,
      system_area: input.system_area,
      finding: input.finding,
      severity: input.severity,
      recommended_action: input.recommended_action,
      suggested_service_id: input.suggested_service_id ?? null,
      suggested_part_id: input.suggested_part_id ?? null,
      created_at: now,
      updated_at: now,
    };

    store.inspectionItems.push(created);

    if (store.repairOrders[roIdx].status === "received") {
      store.repairOrders[roIdx] = {
        ...store.repairOrders[roIdx],
        status: "inspecting",
        updated_at: now,
      };
    }

    await writeLocalStore(store);
    return created;
  }

  const supabase = await createSupabaseServerClient();
  const { data: ro, error: roErr } = await supabase
    .from("repair_orders")
    .select("id, status")
    .eq("id", repairOrderId)
    .single();

  if (roErr || !ro) {
    throw new Error("Không tìm thấy hồ sơ lượt xe để ghi kết quả kiểm tra.");
  }

  const { data: created, error } = await supabase
    .from("inspection_items")
    .insert({
      repair_order_id: repairOrderId,
      system_area: input.system_area,
      finding: input.finding,
      severity: input.severity,
      recommended_action: input.recommended_action,
      suggested_service_id: input.suggested_service_id ?? null,
      suggested_part_id: input.suggested_part_id ?? null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  if (ro.status === "received") {
    await supabase
      .from("repair_orders")
      .update({ status: "inspecting" })
      .eq("id", repairOrderId);
  }

  return created as InspectionItem;
}

export async function deleteInspectionItem(
  repairOrderId: string,
  itemId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    store.inspectionItems = store.inspectionItems.filter(
      (i) => !(i.id === itemId && i.repair_order_id === repairOrderId)
    );
    await writeLocalStore(store);
    return;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("inspection_items")
    .delete()
    .eq("id", itemId)
    .eq("repair_order_id", repairOrderId);

  if (error) throw new Error(error.message);
}
