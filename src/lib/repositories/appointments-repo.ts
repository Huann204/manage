import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeLicensePlate } from "@/lib/utils/format";
import type { AppointmentInput } from "@/lib/validations/workshop";
import type {
  Appointment,
  AppointmentStatus,
  AppointmentWithRelations,
  Customer,
  RepairOrder,
  Vehicle,
} from "@/types/domain";

export interface AppointmentFilterParams {
  search?: string;
  status?: AppointmentStatus | "ALL";
}

function generateNextAppointmentCode(existing: Appointment[]): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prefix = `LH-${ym}-`;
  let maxSeq = 0;
  for (const item of existing) {
    if (item.code.startsWith(prefix)) {
      const n = Number(item.code.slice(prefix.length));
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

function joinAppointments(
  appointments: Appointment[],
  customers: Customer[],
  vehicles: Vehicle[],
  repairOrders: RepairOrder[],
  filters?: AppointmentFilterParams
): AppointmentWithRelations[] {
  const cMap = new Map(customers.map((c) => [c.id, c]));
  const vMap = new Map(vehicles.map((v) => [v.id, v]));
  const roByAppt = new Map<string, RepairOrder>();
  for (const ro of repairOrders) {
    if (ro.appointment_id) roByAppt.set(ro.appointment_id, ro);
  }

  const joined: AppointmentWithRelations[] = appointments.map((a) => {
    const cust = cMap.get(a.customer_id);
    const veh = vMap.get(a.vehicle_id);
    const ro = roByAppt.get(a.id);

    return {
      ...a,
      customer: cust
        ? {
            id: cust.id,
            code: cust.code,
            full_name: cust.full_name,
            phone: cust.phone,
          }
        : {
            id: a.customer_id,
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
            last_odometer_km: veh.last_odometer_km,
          }
        : {
            id: a.vehicle_id,
            license_plate: "N/A",
            brand: "",
            model: "",
            year: null,
            last_odometer_km: null,
          },
      repair_order: ro
        ? {
            id: ro.id,
            code: ro.code,
            status: ro.status,
          }
        : null,
    };
  });

  const q = filters?.search?.trim().toLowerCase();
  const qPlate = q ? normalizeLicensePlate(q) : "";
  const statusFilter = filters?.status ?? "ALL";

  return joined
    .filter((a) => {
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.code.toLowerCase().includes(q) ||
        a.service_request.toLowerCase().includes(q) ||
        a.customer.full_name.toLowerCase().includes(q) ||
        a.customer.phone.includes(q) ||
        a.vehicle.license_plate.toLowerCase().includes(q) ||
        (qPlate.length >= 2 &&
          normalizeLicensePlate(a.vehicle.license_plate).includes(qPlate)) ||
        `${a.vehicle.brand} ${a.vehicle.model}`.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.scheduled_at.localeCompare(a.scheduled_at));
}

export async function listAppointments(
  filters?: AppointmentFilterParams
): Promise<AppointmentWithRelations[]> {
  const supabase = await createSupabaseServerClient();
  const [
    { data: appointments, error: aErr },
    { data: customers, error: cErr },
    { data: vehicles, error: vErr },
    { data: repairOrders, error: rErr },
  ] = await Promise.all([
    supabase
      .from("appointments")
      .select("*")
      .order("scheduled_at", { ascending: false }),
    supabase.from("customers").select("id, code, full_name, phone"),
    supabase
      .from("vehicles")
      .select("id, license_plate, brand, model, year, last_odometer_km"),
    supabase
      .from("repair_orders")
      .select("id, code, status, appointment_id"),
  ]);

  if (aErr) throw new Error(aErr.message);
  if (cErr) throw new Error(cErr.message);
  if (vErr) throw new Error(vErr.message);
  if (rErr) throw new Error(rErr.message);

  return joinAppointments(
    (appointments ?? []) as Appointment[],
    (customers ?? []) as Customer[],
    (vehicles ?? []) as Vehicle[],
    (repairOrders ?? []) as RepairOrder[],
    filters
  );
}

export async function createAppointment(
  input: AppointmentInput
): Promise<Appointment> {
  const supabase = await createSupabaseServerClient();
  const [{ data: vehicle, error: vErr }, { data: existing, error: lErr }] =
    await Promise.all([
      supabase
        .from("vehicles")
        .select("id, customer_id")
        .eq("id", input.vehicle_id)
        .single(),
      supabase.from("appointments").select("code"),
    ]);

  if (vErr || !vehicle) {
    throw new Error("Không tìm thấy phương tiện đã chọn.");
  }
  if (lErr) throw new Error(lErr.message);

  const code = generateNextAppointmentCode((existing ?? []) as Appointment[]);
  const { data, error } = await supabase
    .from("appointments")
    .insert({
      code,
      customer_id: vehicle.customer_id,
      vehicle_id: vehicle.id,
      scheduled_at: input.scheduled_at,
      service_request: input.service_request,
      status: input.status === "checked_in" ? "confirmed" : input.status,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Appointment;
}

export async function updateAppointment(
  id: string,
  input: AppointmentInput
): Promise<Appointment> {
  const supabase = await createSupabaseServerClient();
  const [{ data: current, error: curErr }, { data: vehicle, error: vErr }] =
    await Promise.all([
      supabase.from("appointments").select("id, status").eq("id", id).single(),
      supabase
        .from("vehicles")
        .select("id, customer_id")
        .eq("id", input.vehicle_id)
        .single(),
    ]);

  if (curErr || !current) {
    throw new Error("Không tìm thấy lịch hẹn cần cập nhật.");
  }
  if (current.status === "checked_in") {
    throw new Error(
      "Lịch hẹn này đã được tiếp nhận vào xưởng, không thể chỉnh sửa lại."
    );
  }
  if (vErr || !vehicle) {
    throw new Error("Không tìm thấy phương tiện đã chọn.");
  }

  const { data, error } = await supabase
    .from("appointments")
    .update({
      customer_id: vehicle.customer_id,
      vehicle_id: vehicle.id,
      scheduled_at: input.scheduled_at,
      service_request: input.service_request,
      status: input.status === "checked_in" ? "confirmed" : input.status,
      notes: input.notes ?? null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Appointment;
}

export async function updateAppointmentStatus(
  id: string,
  nextStatus: AppointmentStatus
): Promise<Appointment> {
  const supabase = await createSupabaseServerClient();
  const { data: current, error: curErr } = await supabase
    .from("appointments")
    .select("id, status")
    .eq("id", id)
    .single();

  if (curErr || !current) throw new Error("Không tìm thấy lịch hẹn.");
  if (current.status === "checked_in") {
    throw new Error("Lịch hẹn đã tiếp nhận xe, không thể đổi trạng thái.");
  }

  const { data, error } = await supabase
    .from("appointments")
    .update({ status: nextStatus })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Appointment;
}
