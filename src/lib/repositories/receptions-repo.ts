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
  Payment,
  Quotation,
  QuotationItem,
  QuotationWithItems,
  RepairOrder,
  RepairOrderDetail,
  RepairOrderStatus,
  RepairOrderWithRelations,
  ServiceCatalogItem,
  Technician,
  Vehicle,
  WorkOrderTask,
  WorkOrderTaskWithTechnician,
} from "@/types/domain";

export interface RepairOrderWorkspaceData {
  detail: RepairOrderDetail;
  services: ServiceCatalogItem[];
  parts: PartCatalogItem[];
  technicians: Technician[];
}

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

type EmbeddedRepairOrderRow = RepairOrder & {
  customer?: Pick<Customer, "id" | "code" | "full_name" | "phone"> | Pick<Customer, "id" | "code" | "full_name" | "phone">[] | null;
  vehicle?: Pick<Vehicle, "id" | "license_plate" | "brand" | "model" | "year" | "color"> | Pick<Vehicle, "id" | "license_plate" | "brand" | "model" | "year" | "color">[] | null;
  appointment?: Pick<Appointment, "id" | "code" | "scheduled_at"> | Pick<Appointment, "id" | "code" | "scheduled_at">[] | null;
  inspection_items?: Array<{ id: string }> | null;
};

function mapEmbeddedRepairOrder(
  row: EmbeddedRepairOrderRow,
  overrideInspectionCount?: number
): RepairOrderWithRelations {
  const { customer: rawCust, vehicle: rawVeh, appointment: rawAppt, inspection_items, ...ro } = row;
  const cust = unwrapRelation(rawCust);
  const veh = unwrapRelation(rawVeh);
  const appt = unwrapRelation(rawAppt);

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
    customer: cust ?? {
      id: ro.customer_id,
      code: "N/A",
      full_name: "Khách không xác định",
      phone: "",
    },
    vehicle: veh ?? {
      id: ro.vehicle_id,
      license_plate: "N/A",
      brand: "",
      model: "",
      year: null,
      color: null,
    },
    appointment: appt ?? null,
    inspection_count: overrideInspectionCount ?? inspection_items?.length ?? 0,
  };
}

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
    supabase.from("customers").select("id, code, full_name, phone"),
    supabase
      .from("vehicles")
      .select("id, license_plate, brand, model, year, color"),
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

const REPAIR_ORDER_EMBED_SELECT =
  "*, customer:customers(id, code, full_name, phone), vehicle:vehicles(id, license_plate, brand, model, year, color), appointment:appointments(id, code, scheduled_at), inspection_items(id)";

export async function listRepairOrdersByCustomer(
  customerId: string
): Promise<RepairOrderWithRelations[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("repair_orders")
    .select(REPAIR_ORDER_EMBED_SELECT)
    .eq("customer_id", customerId)
    .order("received_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as EmbeddedRepairOrderRow[]).map((row) =>
    mapEmbeddedRepairOrder(row)
  );
}

export async function listRepairOrdersByVehicle(
  vehicleId: string
): Promise<RepairOrderWithRelations[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("repair_orders")
    .select(REPAIR_ORDER_EMBED_SELECT)
    .eq("vehicle_id", vehicleId)
    .order("received_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as EmbeddedRepairOrderRow[]).map((row) =>
    mapEmbeddedRepairOrder(row)
  );
}

/**
 * Fetch the full reception workspace bundle in a single parallel Supabase round-trip.
 */
export async function getRepairOrderWorkspaceData(
  id: string
): Promise<RepairOrderWorkspaceData | null> {
  const supabase = await createSupabaseServerClient();
  const [
    { data: ro, error: rErr },
    { data: inspItems, error: iErr },
    { data: rawQuotations, error: qErr },
    { data: rawTasks, error: tErr },
    { data: rawPayments, error: payErr },
    { data: rawServices, error: sErr },
    { data: rawParts, error: pErr },
    { data: rawTechnicians, error: kErr },
  ] = await Promise.all([
    supabase
      .from("repair_orders")
      .select(
        "*, customer:customers(id, code, full_name, phone), vehicle:vehicles(id, license_plate, brand, model, year, color), appointment:appointments(id, code, scheduled_at)"
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("inspection_items")
      .select("*")
      .eq("repair_order_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("quotations")
      .select("*, quotation_items(*)")
      .eq("repair_order_id", id)
      .order("version_number", { ascending: true }),
    supabase
      .from("work_order_tasks")
      .select("*")
      .eq("repair_order_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("payments")
      .select("*")
      .eq("repair_order_id", id)
      .order("payment_date", { ascending: false }),
    supabase
      .from("service_catalog")
      .select("*")
      .order("service_code", { ascending: true }),
    supabase
      .from("part_catalog")
      .select("*")
      .order("part_code", { ascending: true }),
    supabase
      .from("technicians")
      .select("*")
      .order("code", { ascending: true }),
  ]);

  if (rErr) throw new Error(rErr.message);
  if (!ro) return null;
  if (iErr) throw new Error(iErr.message);
  if (qErr) throw new Error(qErr.message);
  if (tErr) throw new Error(tErr.message);
  if (payErr) throw new Error(payErr.message);
  if (sErr) throw new Error(sErr.message);
  if (pErr) throw new Error(pErr.message);
  if (kErr) throw new Error(kErr.message);

  const services = ((rawServices ?? []) as ServiceCatalogItem[]).map((s) => ({
    ...s,
    standard_price: Number(s.standard_price),
  }));
  const parts = ((rawParts ?? []) as PartCatalogItem[]).map((p) => ({
    ...p,
    reference_price: Number(p.reference_price),
  }));
  const technicians = (rawTechnicians ?? []) as Technician[];

  const svcMap = new Map(services.map((s) => [s.id, s]));
  const partMap = new Map(parts.map((p) => [p.id, p]));
  const techMap = new Map(technicians.map((t) => [t.id, t]));

  const inspectionList = (inspItems ?? []) as InspectionItem[];
  const enrichedItems: InspectionItemWithCatalog[] = inspectionList.map(
    (item) => {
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
    }
  );

  const quotations: QuotationWithItems[] = (
    (rawQuotations ?? []) as Array<
      Quotation & { quotation_items?: QuotationItem[] | null }
    >
  ).map(({ quotation_items, ...q }) => ({
    ...q,
    total_quoted: Number(q.total_quoted),
    total_approved: Number(q.total_approved),
    items: (quotation_items ?? [])
      .map((item) => ({
        ...item,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        line_total: Number(item.line_total),
      }))
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }));

  const workOrderTasks: WorkOrderTaskWithTechnician[] = (
    (rawTasks ?? []) as WorkOrderTask[]
  ).map((raw) => {
    const tech = raw.technician_id ? techMap.get(raw.technician_id) : undefined;
    return {
      ...raw,
      quantity: Number(raw.quantity),
      rework_count: Number(raw.rework_count ?? 0),
      technician: tech
        ? {
            id: tech.id,
            code: tech.code,
            full_name: tech.full_name,
            specialty: tech.specialty,
          }
        : null,
    };
  });

  const payments: Payment[] = ((rawPayments ?? []) as Payment[]).map((p) => ({
    ...p,
    amount: Number(p.amount),
  }));

  const summary = mapEmbeddedRepairOrder(
    ro as EmbeddedRepairOrderRow,
    inspectionList.length
  );

  return {
    detail: {
      ...summary,
      inspection_items: enrichedItems,
      quotations,
      work_order_tasks: workOrderTasks,
      payments,
    },
    services,
    parts,
    technicians,
  };
}

export async function getRepairOrderDetail(
  id: string
): Promise<RepairOrderDetail | null> {
  const workspace = await getRepairOrderWorkspaceData(id);
  return workspace?.detail ?? null;
}

export async function createRepairOrder(
  input: ReceptionInput
): Promise<RepairOrder> {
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
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("inspection_items")
    .delete()
    .eq("id", itemId)
    .eq("repair_order_id", repairOrderId);

  if (error) throw new Error(error.message);
}
