import { randomUUID } from "node:crypto";
import { readLocalStore, writeLocalStore } from "@/lib/db/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeLicensePlate } from "@/lib/utils/format";
import type { HandoverInput, TechnicianInput } from "@/lib/validations/workshop";
import type {
  Customer,
  Quotation,
  QuotationItem,
  RepairOrder,
  RepairOrderStatus,
  Technician,
  Vehicle,
  WorkOrderSummaryItem,
  WorkOrderTask,
  WorkOrderTaskStatus,
  WorkOrderTaskWithTechnician,
} from "@/types/domain";

export interface WorkOrderFilterParams {
  search?: string;
  status?: string;
  technicianId?: string;
}

function generateNextTechnicianCode(existing: Technician[]): string {
  const prefix = "KTV-";
  let maxSeq = 0;
  for (const t of existing) {
    if (t.code.startsWith(prefix)) {
      const n = Number(t.code.slice(prefix.length));
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(2, "0")}`;
}

function generateNextWorkOrderCode(
  existingCodes: (string | null | undefined)[]
): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prefix = `LSC-${ym}-`;
  let maxSeq = 0;
  for (const code of existingCodes) {
    if (code && code.startsWith(prefix)) {
      const n = Number(code.slice(prefix.length));
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

function normalizeTask(raw: WorkOrderTask): WorkOrderTask {
  return {
    ...raw,
    quantity: Number(raw.quantity),
    rework_count: Number(raw.rework_count ?? 0),
  };
}

export async function listTechnicians(): Promise<Technician[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return [...store.technicians].sort((a, b) => a.code.localeCompare(b.code));
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("technicians")
    .select("*")
    .order("code", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Technician[];
}

export async function createTechnician(
  input: TechnicianInput
): Promise<Technician> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const now = new Date().toISOString();
    const created: Technician = {
      id: randomUUID(),
      code: generateNextTechnicianCode(store.technicians),
      full_name: input.full_name,
      specialty: input.specialty,
      phone: input.phone ?? null,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    store.technicians.push(created);
    await writeLocalStore(store);
    return created;
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing, error: eErr } = await supabase
    .from("technicians")
    .select("code");
  if (eErr) throw new Error(eErr.message);

  const code = generateNextTechnicianCode((existing ?? []) as Technician[]);
  const { data: created, error: insErr } = await supabase
    .from("technicians")
    .insert({
      code,
      full_name: input.full_name,
      specialty: input.specialty,
      phone: input.phone ?? null,
      is_active: true,
    })
    .select("*")
    .single();

  if (insErr) throw new Error(insErr.message);
  return created as Technician;
}

export async function toggleTechnicianActive(
  id: string,
  isActive: boolean
): Promise<Technician> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.technicians.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error("Không tìm thấy kỹ thuật viên.");
    store.technicians[idx] = {
      ...store.technicians[idx],
      is_active: isActive,
      updated_at: new Date().toISOString(),
    };
    await writeLocalStore(store);
    return store.technicians[idx];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("technicians")
    .update({ is_active: isActive })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Technician;
}

export async function listWorkOrderTasksByRepairOrder(
  repairOrderId: string
): Promise<WorkOrderTaskWithTechnician[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const techMap = new Map(store.technicians.map((t) => [t.id, t]));
    return store.workOrderTasks
      .filter((t) => t.repair_order_id === repairOrderId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((raw) => {
        const task = normalizeTask(raw);
        const tech = task.technician_id
          ? techMap.get(task.technician_id)
          : undefined;
        return {
          ...task,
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
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: tasks, error: tErr }, { data: techs, error: kErr }] =
    await Promise.all([
      supabase
        .from("work_order_tasks")
        .select("*")
        .eq("repair_order_id", repairOrderId)
        .order("created_at", { ascending: true }),
      supabase.from("technicians").select("id, code, full_name, specialty"),
    ]);

  if (tErr) throw new Error(tErr.message);
  if (kErr) throw new Error(kErr.message);

  const techMap = new Map(
    ((techs ?? []) as Technician[]).map((t) => [t.id, t])
  );

  return ((tasks ?? []) as WorkOrderTask[]).map((raw) => {
    const task = normalizeTask(raw);
    const tech = task.technician_id
      ? techMap.get(task.technician_id)
      : undefined;
    return {
      ...task,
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
}

export async function listWorkOrders(
  filters?: WorkOrderFilterParams
): Promise<WorkOrderSummaryItem[]> {
  let repairOrders: RepairOrder[];
  let customers: Customer[];
  let vehicles: Vehicle[];
  let quotations: Quotation[];
  let quotationItems: QuotationItem[];
  let tasks: WorkOrderTask[];
  let technicians: Technician[];

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    repairOrders = store.repairOrders;
    customers = store.customers;
    vehicles = store.vehicles;
    quotations = store.quotations;
    quotationItems = store.quotationItems;
    tasks = store.workOrderTasks;
    technicians = store.technicians;
  } else {
    const supabase = await createSupabaseServerClient();
    const [roRes, cRes, vRes, qRes, qiRes, tRes, kRes] = await Promise.all([
      supabase
        .from("repair_orders")
        .select("*")
        .order("received_at", { ascending: false }),
      supabase.from("customers").select("id, code, full_name, phone"),
      supabase
        .from("vehicles")
        .select("id, license_plate, brand, model, year"),
      supabase.from("quotations").select("id, repair_order_id"),
      supabase
        .from("quotation_items")
        .select("id, quotation_id, approval_status"),
      supabase.from("work_order_tasks").select("*"),
      supabase.from("technicians").select("id, code, full_name"),
    ]);

    if (roRes.error) throw new Error(roRes.error.message);
    if (cRes.error) throw new Error(cRes.error.message);
    if (vRes.error) throw new Error(vRes.error.message);
    if (qRes.error) throw new Error(qRes.error.message);
    if (qiRes.error) throw new Error(qiRes.error.message);
    if (tRes.error) throw new Error(tRes.error.message);
    if (kRes.error) throw new Error(kRes.error.message);

    repairOrders = (roRes.data ?? []) as RepairOrder[];
    customers = (cRes.data ?? []) as Customer[];
    vehicles = (vRes.data ?? []) as Vehicle[];
    quotations = (qRes.data ?? []) as Quotation[];
    quotationItems = (qiRes.data ?? []) as QuotationItem[];
    tasks = (tRes.data ?? []) as WorkOrderTask[];
    technicians = (kRes.data ?? []) as Technician[];
  }

  const cMap = new Map(customers.map((c) => [c.id, c]));
  const vMap = new Map(vehicles.map((v) => [v.id, v]));
  const techMap = new Map(technicians.map((t) => [t.id, t]));

  const quoteToRo = new Map<string, string>();
  for (const q of quotations) {
    quoteToRo.set(q.id, q.repair_order_id);
  }

  const approvedByRo = new Map<string, Set<string>>();
  for (const qi of quotationItems) {
    if (qi.approval_status !== "approved") continue;
    const roId = quoteToRo.get(qi.quotation_id);
    if (!roId) continue;
    const set = approvedByRo.get(roId) ?? new Set<string>();
    set.add(qi.id);
    approvedByRo.set(roId, set);
  }

  const tasksByRo = new Map<string, WorkOrderTask[]>();
  for (const raw of tasks) {
    const task = normalizeTask(raw);
    const arr = tasksByRo.get(task.repair_order_id) ?? [];
    arr.push(task);
    tasksByRo.set(task.repair_order_id, arr);
  }

  const items: WorkOrderSummaryItem[] = [];

  for (const ro of repairOrders) {
    const approvedIds = approvedByRo.get(ro.id) ?? new Set<string>();
    const roTasks = tasksByRo.get(ro.id) ?? [];

    if (!ro.work_order_code && roTasks.length === 0 && approvedIds.size === 0) {
      continue;
    }

    const syncedQuoteItemIds = new Set(
      roTasks
        .map((t) => t.quotation_item_id)
        .filter((id): id is string => Boolean(id))
    );
    let unsyncedApproved = 0;
    for (const qItemId of approvedIds) {
      if (!syncedQuoteItemIds.has(qItemId)) unsyncedApproved += 1;
    }

    let pendingCount = 0;
    let inProgressCount = 0;
    let completedCount = 0;
    let reworkCount = 0;
    let qcPassedCount = 0;
    let qcFailedCount = 0;
    const assignedTechMap = new Map<
      string,
      { id: string; code: string; full_name: string }
    >();

    for (const t of roTasks) {
      if (t.task_status === "pending") pendingCount += 1;
      else if (t.task_status === "in_progress") inProgressCount += 1;
      else if (t.task_status === "completed") completedCount += 1;
      else if (t.task_status === "rework") reworkCount += 1;

      if (t.qc_status === "passed") qcPassedCount += 1;
      else if (t.qc_status === "failed") qcFailedCount += 1;

      if (t.technician_id) {
        const tech = techMap.get(t.technician_id);
        if (tech && !assignedTechMap.has(tech.id)) {
          assignedTechMap.set(tech.id, {
            id: tech.id,
            code: tech.code,
            full_name: tech.full_name,
          });
        }
      }
    }

    const cust = cMap.get(ro.customer_id);
    const veh = vMap.get(ro.vehicle_id);

    items.push({
      repair_order_id: ro.id,
      repair_order_code: ro.code,
      work_order_code: ro.work_order_code ?? null,
      work_order_created_at: ro.work_order_created_at ?? null,
      status: ro.status,
      received_at: ro.received_at,
      delivered_at: ro.delivered_at ?? null,
      odometer_km: ro.odometer_km,
      total_approved_amount: Number(ro.total_amount),
      approved_item_count: approvedIds.size,
      unsynced_approved_count: unsyncedApproved,
      task_count: roTasks.length,
      pending_count: pendingCount,
      in_progress_count: inProgressCount,
      completed_count: completedCount,
      rework_count: reworkCount,
      qc_passed_count: qcPassedCount,
      qc_failed_count: qcFailedCount,
      technicians: Array.from(assignedTechMap.values()),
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
          }
        : {
            id: ro.vehicle_id,
            license_plate: "N/A",
            brand: "",
            model: "",
            year: null,
          },
    });
  }

  const q = filters?.search?.trim().toLowerCase();
  const qPlate = q ? normalizeLicensePlate(q) : "";
  const statusFilter = filters?.status ?? "ALL";
  const techFilter = filters?.technicianId ?? "ALL";

  return items
    .filter((item) => {
      if (statusFilter === "NEEDS_SYNC") {
        if (item.unsynced_approved_count === 0) return false;
      } else if (statusFilter === "REWORK") {
        if (item.rework_count === 0 && item.qc_failed_count === 0) return false;
      } else if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }

      if (
        techFilter !== "ALL" &&
        !item.technicians.some((t) => t.id === techFilter)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        (item.work_order_code?.toLowerCase().includes(q) ?? false) ||
        item.repair_order_code.toLowerCase().includes(q) ||
        item.customer.full_name.toLowerCase().includes(q) ||
        item.customer.phone.includes(q) ||
        item.vehicle.license_plate.toLowerCase().includes(q) ||
        (qPlate.length >= 2 &&
          normalizeLicensePlate(item.vehicle.license_plate).includes(qPlate)) ||
        `${item.vehicle.brand} ${item.vehicle.model}`.toLowerCase().includes(q)
      );
    })
    .sort((a, b) =>
      (b.work_order_created_at ?? b.received_at).localeCompare(
        a.work_order_created_at ?? a.received_at
      )
    );
}

async function recalculateRepairOrderWorkflowStatus(
  repairOrderId: string
): Promise<RepairOrderStatus> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const roIdx = store.repairOrders.findIndex((r) => r.id === repairOrderId);
    if (roIdx === -1) throw new Error("Không tìm thấy hồ sơ lượt xe.");

    const current = store.repairOrders[roIdx];
    if (current.status === "delivered" || current.status === "cancelled") {
      return current.status;
    }

    const tasks = store.workOrderTasks.filter(
      (t) => t.repair_order_id === repairOrderId
    );
    if (tasks.length === 0) return current.status;

    const allCompleted = tasks.every((t) => t.task_status === "completed");
    const allQcPassed =
      allCompleted && tasks.every((t) => t.qc_status === "passed");

    let nextStatus: RepairOrderStatus = "repairing";
    if (allQcPassed) {
      nextStatus = "ready_for_delivery";
    } else if (allCompleted) {
      nextStatus = "qc_pending";
    }

    if (nextStatus !== current.status) {
      store.repairOrders[roIdx] = {
        ...current,
        status: nextStatus,
        updated_at: new Date().toISOString(),
      };
      await writeLocalStore(store);
    }

    return nextStatus;
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: ro, error: rErr }, { data: tasks, error: tErr }] =
    await Promise.all([
      supabase
        .from("repair_orders")
        .select("id, status")
        .eq("id", repairOrderId)
        .single(),
      supabase
        .from("work_order_tasks")
        .select("task_status, qc_status")
        .eq("repair_order_id", repairOrderId),
    ]);

  if (rErr || !ro) throw new Error(rErr?.message ?? "Không tìm thấy hồ sơ lượt xe.");
  if (tErr) throw new Error(tErr.message);

  const currentStatus = ro.status as RepairOrderStatus;
  if (currentStatus === "delivered" || currentStatus === "cancelled") {
    return currentStatus;
  }

  const taskList = (tasks ?? []) as Pick<
    WorkOrderTask,
    "task_status" | "qc_status"
  >[];
  if (taskList.length === 0) return currentStatus;

  const allCompleted = taskList.every((t) => t.task_status === "completed");
  const allQcPassed =
    allCompleted && taskList.every((t) => t.qc_status === "passed");

  let nextStatus: RepairOrderStatus = "repairing";
  if (allQcPassed) {
    nextStatus = "ready_for_delivery";
  } else if (allCompleted) {
    nextStatus = "qc_pending";
  }

  if (nextStatus !== currentStatus) {
    const { error: upErr } = await supabase
      .from("repair_orders")
      .update({ status: nextStatus })
      .eq("id", repairOrderId);
    if (upErr) throw new Error(upErr.message);
  }

  return nextStatus;
}

export async function syncWorkOrderFromApprovedQuotations(
  repairOrderId: string
): Promise<{
  work_order_code: string;
  added_count: number;
  total_tasks: number;
}> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const roIdx = store.repairOrders.findIndex((r) => r.id === repairOrderId);
    if (roIdx === -1) throw new Error("Không tìm thấy hồ sơ lượt xe.");

    const ro = store.repairOrders[roIdx];
    if (ro.status === "delivered" || ro.status === "cancelled") {
      throw new Error(
        "Hồ sơ đã bàn giao hoặc đã hủy, không thể lập hoặc đồng bộ lệnh sửa chữa."
      );
    }

    const roQuoteIds = new Set(
      store.quotations
        .filter((q) => q.repair_order_id === repairOrderId)
        .map((q) => q.id)
    );
    const approvedItems = store.quotationItems.filter(
      (i) => roQuoteIds.has(i.quotation_id) && i.approval_status === "approved"
    );

    if (approvedItems.length === 0) {
      throw new Error(
        "Chưa có hạng mục nào được khách hàng đồng ý trong báo giá để lập lệnh sửa chữa."
      );
    }

    const existingTasks = store.workOrderTasks.filter(
      (t) => t.repair_order_id === repairOrderId
    );
    const syncedItemIds = new Set(
      existingTasks
        .map((t) => t.quotation_item_id)
        .filter((id): id is string => Boolean(id))
    );

    const missingItems = approvedItems.filter((i) => !syncedItemIds.has(i.id));
    const now = new Date().toISOString();

    const workOrderCode =
      ro.work_order_code ??
      generateNextWorkOrderCode(
        store.repairOrders.map((r) => r.work_order_code)
      );

    store.repairOrders[roIdx] = {
      ...ro,
      work_order_code: workOrderCode,
      work_order_created_at: ro.work_order_created_at ?? now,
      updated_at: now,
    };

    for (const item of missingItems) {
      store.workOrderTasks.push({
        id: randomUUID(),
        repair_order_id: repairOrderId,
        quotation_item_id: item.id,
        task_code: item.item_code,
        task_name: item.item_name,
        item_type: item.item_type,
        unit: item.unit,
        quantity: Number(item.quantity),
        technician_id: null,
        task_status: "pending",
        qc_status: "pending",
        qc_note: null,
        qc_checked_at: null,
        rework_count: 0,
        work_notes: null,
        started_at: null,
        completed_at: null,
        created_at: now,
        updated_at: now,
      });
    }

    await writeLocalStore(store);
    await recalculateRepairOrderWorkflowStatus(repairOrderId);

    return {
      work_order_code: workOrderCode,
      added_count: missingItems.length,
      total_tasks: existingTasks.length + missingItems.length,
    };
  }

  const supabase = await createSupabaseServerClient();
  const [
    { data: ro, error: rErr },
    { data: allCodes, error: cErr },
    { data: quotes, error: qErr },
    { data: existingTasks, error: tErr },
  ] = await Promise.all([
    supabase
      .from("repair_orders")
      .select("*")
      .eq("id", repairOrderId)
      .single(),
    supabase.from("repair_orders").select("work_order_code"),
    supabase
      .from("quotations")
      .select("id")
      .eq("repair_order_id", repairOrderId),
    supabase
      .from("work_order_tasks")
      .select("id, quotation_item_id")
      .eq("repair_order_id", repairOrderId),
  ]);

  if (rErr || !ro) throw new Error(rErr?.message ?? "Không tìm thấy hồ sơ lượt xe.");
  if (cErr) throw new Error(cErr.message);
  if (qErr) throw new Error(qErr.message);
  if (tErr) throw new Error(tErr.message);

  if (ro.status === "delivered" || ro.status === "cancelled") {
    throw new Error(
      "Hồ sơ đã bàn giao hoặc đã hủy, không thể lập hoặc đồng bộ lệnh sửa chữa."
    );
  }

  const quoteIds = ((quotes ?? []) as { id: string }[]).map((q) => q.id);
  if (quoteIds.length === 0) {
    throw new Error(
      "Hồ sơ chưa có báo giá. Hãy lập báo giá và ghi nhận khách đồng ý trước khi lập lệnh sửa chữa."
    );
  }

  const { data: approvedItems, error: aiErr } = await supabase
    .from("quotation_items")
    .select("*")
    .in("quotation_id", quoteIds)
    .eq("approval_status", "approved")
    .order("created_at", { ascending: true });

  if (aiErr) throw new Error(aiErr.message);

  const approvedList = (approvedItems ?? []) as QuotationItem[];
  if (approvedList.length === 0) {
    throw new Error(
      "Chưa có hạng mục nào được khách hàng đồng ý trong báo giá để lập lệnh sửa chữa."
    );
  }

  const syncedIds = new Set(
    ((existingTasks ?? []) as { quotation_item_id: string | null }[])
      .map((t) => t.quotation_item_id)
      .filter((id): id is string => Boolean(id))
  );

  const missingItems = approvedList.filter((i) => !syncedIds.has(i.id));
  const now = new Date().toISOString();

  const workOrderCode =
    (ro.work_order_code as string | null) ??
    generateNextWorkOrderCode(
      ((allCodes ?? []) as { work_order_code: string | null }[]).map(
        (r) => r.work_order_code
      )
    );

  if (!ro.work_order_code) {
    const { error: upRoErr } = await supabase
      .from("repair_orders")
      .update({
        work_order_code: workOrderCode,
        work_order_created_at: ro.work_order_created_at ?? now,
      })
      .eq("id", repairOrderId);
    if (upRoErr) throw new Error(upRoErr.message);
  }

  if (missingItems.length > 0) {
    const rowsToInsert = missingItems.map((item) => ({
      repair_order_id: repairOrderId,
      quotation_item_id: item.id,
      task_code: item.item_code,
      task_name: item.item_name,
      item_type: item.item_type,
      unit: item.unit,
      quantity: Number(item.quantity),
      task_status: "pending",
      qc_status: "pending",
    }));

    const { error: insErr } = await supabase
      .from("work_order_tasks")
      .insert(rowsToInsert);
    if (insErr) throw new Error(insErr.message);
  }

  await recalculateRepairOrderWorkflowStatus(repairOrderId);

  return {
    work_order_code: workOrderCode,
    added_count: missingItems.length,
    total_tasks: (existingTasks?.length ?? 0) + missingItems.length,
  };
}

export async function assignTechnicianToTask(
  taskId: string,
  technicianId: string | null
): Promise<WorkOrderTask> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.workOrderTasks.findIndex((t) => t.id === taskId);
    if (idx === -1) throw new Error("Không tìm thấy hạng mục sửa chữa.");

    if (technicianId) {
      const tech = store.technicians.find((k) => k.id === technicianId);
      if (!tech) throw new Error("Không tìm thấy kỹ thuật viên đã chọn.");
      if (!tech.is_active) {
        throw new Error("Kỹ thuật viên này đang ở trạng thái ngừng phân công.");
      }
    }

    store.workOrderTasks[idx] = {
      ...store.workOrderTasks[idx],
      technician_id: technicianId,
      updated_at: new Date().toISOString(),
    };
    await writeLocalStore(store);
    return store.workOrderTasks[idx];
  }

  const supabase = await createSupabaseServerClient();
  if (technicianId) {
    const { data: tech, error: kErr } = await supabase
      .from("technicians")
      .select("id, is_active")
      .eq("id", technicianId)
      .single();
    if (kErr || !tech) throw new Error("Không tìm thấy kỹ thuật viên đã chọn.");
    if (!tech.is_active) {
      throw new Error("Kỹ thuật viên này đang ở trạng thái ngừng phân công.");
    }
  }

  const { data, error } = await supabase
    .from("work_order_tasks")
    .update({ technician_id: technicianId })
    .eq("id", taskId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return normalizeTask(data as WorkOrderTask);
}

export async function updateWorkOrderTaskStatus(
  taskId: string,
  taskStatus: Extract<WorkOrderTaskStatus, "pending" | "in_progress" | "completed">,
  workNotes?: string | null
): Promise<WorkOrderTask> {
  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.workOrderTasks.findIndex((t) => t.id === taskId);
    if (idx === -1) throw new Error("Không tìm thấy hạng mục sửa chữa.");

    const existing = store.workOrderTasks[idx];
    const ro = store.repairOrders.find((r) => r.id === existing.repair_order_id);
    if (ro && (ro.status === "delivered" || ro.status === "cancelled")) {
      throw new Error("Hồ sơ đã bàn giao hoặc đã hủy, không thể đổi tiến độ.");
    }

    const nextStartedAt =
      taskStatus === "in_progress" || taskStatus === "completed"
        ? existing.started_at ?? now
        : existing.started_at;
    const nextCompletedAt = taskStatus === "completed" ? now : null;
    const nextQcStatus =
      taskStatus === "completed" && existing.qc_status === "failed"
        ? "pending"
        : taskStatus !== "completed" && existing.qc_status === "passed"
          ? "pending"
          : existing.qc_status;

    store.workOrderTasks[idx] = {
      ...existing,
      task_status: taskStatus,
      qc_status: nextQcStatus,
      work_notes: workNotes !== undefined ? workNotes : existing.work_notes,
      started_at: nextStartedAt,
      completed_at: nextCompletedAt,
      updated_at: now,
    };

    await writeLocalStore(store);
    await recalculateRepairOrderWorkflowStatus(existing.repair_order_id);
    return store.workOrderTasks[idx];
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing, error: tErr } = await supabase
    .from("work_order_tasks")
    .select("*")
    .eq("id", taskId)
    .single();

  if (tErr || !existing) {
    throw new Error(tErr?.message ?? "Không tìm thấy hạng mục sửa chữa.");
  }

  const { data: ro, error: rErr } = await supabase
    .from("repair_orders")
    .select("status")
    .eq("id", existing.repair_order_id)
    .single();
  if (rErr) throw new Error(rErr.message);
  if (ro && (ro.status === "delivered" || ro.status === "cancelled")) {
    throw new Error("Hồ sơ đã bàn giao hoặc đã hủy, không thể đổi tiến độ.");
  }

  const nextStartedAt =
    taskStatus === "in_progress" || taskStatus === "completed"
      ? (existing.started_at as string | null) ?? now
      : (existing.started_at as string | null);
  const nextCompletedAt = taskStatus === "completed" ? now : null;
  const nextQcStatus =
    taskStatus === "completed" && existing.qc_status === "failed"
      ? "pending"
      : taskStatus !== "completed" && existing.qc_status === "passed"
        ? "pending"
        : existing.qc_status;

  const updatePayload: Record<string, unknown> = {
    task_status: taskStatus,
    qc_status: nextQcStatus,
    started_at: nextStartedAt,
    completed_at: nextCompletedAt,
  };
  if (workNotes !== undefined) {
    updatePayload.work_notes = workNotes;
  }

  const { data: updated, error: upErr } = await supabase
    .from("work_order_tasks")
    .update(updatePayload)
    .eq("id", taskId)
    .select("*")
    .single();

  if (upErr) throw new Error(upErr.message);
  await recalculateRepairOrderWorkflowStatus(existing.repair_order_id as string);
  return normalizeTask(updated as WorkOrderTask);
}

export async function recordTaskQcResult(
  taskId: string,
  result: "passed" | "failed",
  qcNote?: string | null
): Promise<WorkOrderTask> {
  const now = new Date().toISOString();
  const trimmedNote = qcNote?.trim() || null;

  if (result === "failed" && (!trimmedNote || trimmedNote.length < 3)) {
    throw new Error(
      "Vui lòng ghi rõ lý do không đạt QC (ít nhất 3 ký tự) để kỹ thuật viên xử lý lại."
    );
  }

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.workOrderTasks.findIndex((t) => t.id === taskId);
    if (idx === -1) throw new Error("Không tìm thấy hạng mục sửa chữa.");

    const existing = store.workOrderTasks[idx];
    const ro = store.repairOrders.find((r) => r.id === existing.repair_order_id);
    if (ro && (ro.status === "delivered" || ro.status === "cancelled")) {
      throw new Error("Hồ sơ đã bàn giao hoặc đã hủy, không thể cập nhật QC.");
    }

    if (existing.task_status !== "completed") {
      throw new Error(
        "Chỉ kiểm tra chất lượng (QC) sau khi kỹ thuật viên đã báo hoàn thành hạng mục."
      );
    }

    store.workOrderTasks[idx] = {
      ...existing,
      task_status: result === "failed" ? "rework" : "completed",
      qc_status: result,
      qc_note: trimmedNote,
      qc_checked_at: now,
      rework_count:
        result === "failed"
          ? Number(existing.rework_count ?? 0) + 1
          : Number(existing.rework_count ?? 0),
      updated_at: now,
    };

    await writeLocalStore(store);
    await recalculateRepairOrderWorkflowStatus(existing.repair_order_id);
    return store.workOrderTasks[idx];
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing, error: tErr } = await supabase
    .from("work_order_tasks")
    .select("*")
    .eq("id", taskId)
    .single();

  if (tErr || !existing) {
    throw new Error(tErr?.message ?? "Không tìm thấy hạng mục sửa chữa.");
  }

  const { data: ro, error: rErr } = await supabase
    .from("repair_orders")
    .select("status")
    .eq("id", existing.repair_order_id)
    .single();
  if (rErr) throw new Error(rErr.message);
  if (ro && (ro.status === "delivered" || ro.status === "cancelled")) {
    throw new Error("Hồ sơ đã bàn giao hoặc đã hủy, không thể cập nhật QC.");
  }

  if (existing.task_status !== "completed") {
    throw new Error(
      "Chỉ kiểm tra chất lượng (QC) sau khi kỹ thuật viên đã báo hoàn thành hạng mục."
    );
  }

  const { data: updated, error: upErr } = await supabase
    .from("work_order_tasks")
    .update({
      task_status: result === "failed" ? "rework" : "completed",
      qc_status: result,
      qc_note: trimmedNote,
      qc_checked_at: now,
      rework_count:
        result === "failed"
          ? Number(existing.rework_count ?? 0) + 1
          : Number(existing.rework_count ?? 0),
    })
    .eq("id", taskId)
    .select("*")
    .single();

  if (upErr) throw new Error(upErr.message);
  await recalculateRepairOrderWorkflowStatus(existing.repair_order_id as string);
  return normalizeTask(updated as WorkOrderTask);
}

export async function completeVehicleHandover(
  repairOrderId: string,
  input: HandoverInput
): Promise<RepairOrder> {
  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const roIdx = store.repairOrders.findIndex((r) => r.id === repairOrderId);
    if (roIdx === -1) throw new Error("Không tìm thấy hồ sơ lượt xe.");

    const ro = store.repairOrders[roIdx];
    if (ro.status === "delivered") {
      throw new Error("Hồ sơ này đã được bàn giao xe trước đó.");
    }
    if (ro.status === "cancelled") {
      throw new Error("Không thể bàn giao hồ sơ đã hủy.");
    }

    const tasks = store.workOrderTasks.filter(
      (t) => t.repair_order_id === repairOrderId
    );
    if (tasks.length === 0) {
      throw new Error(
        "Hồ sơ chưa có hạng mục sửa chữa nào. Hãy lập lệnh sửa chữa và hoàn tất QC trước khi bàn giao."
      );
    }

    const pendingOrRework = tasks.filter(
      (t) => t.task_status !== "completed" || t.qc_status !== "passed"
    );
    if (pendingOrRework.length > 0) {
      throw new Error(
        `Còn ${pendingOrRework.length} hạng mục chưa hoàn tất sửa chữa hoặc chưa đạt kiểm tra chất lượng (QC).`
      );
    }

    store.repairOrders[roIdx] = {
      ...ro,
      status: "delivered",
      delivered_at: now,
      handover_receiver_name: input.handover_receiver_name,
      handover_odometer_km: input.handover_odometer_km,
      handover_notes: input.handover_notes ?? null,
      updated_at: now,
    };

    const vIdx = store.vehicles.findIndex((v) => v.id === ro.vehicle_id);
    if (vIdx !== -1) {
      const veh = store.vehicles[vIdx];
      if (
        veh.last_odometer_km === null ||
        input.handover_odometer_km > veh.last_odometer_km
      ) {
        store.vehicles[vIdx] = {
          ...veh,
          last_odometer_km: input.handover_odometer_km,
          updated_at: now,
        };
      }
    }

    await writeLocalStore(store);
    return store.repairOrders[roIdx];
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: ro, error: rErr }, { data: tasks, error: tErr }] =
    await Promise.all([
      supabase
        .from("repair_orders")
        .select("*")
        .eq("id", repairOrderId)
        .single(),
      supabase
        .from("work_order_tasks")
        .select("id, task_status, qc_status")
        .eq("repair_order_id", repairOrderId),
    ]);

  if (rErr || !ro) throw new Error(rErr?.message ?? "Không tìm thấy hồ sơ lượt xe.");
  if (tErr) throw new Error(tErr.message);

  if (ro.status === "delivered") {
    throw new Error("Hồ sơ này đã được bàn giao xe trước đó.");
  }
  if (ro.status === "cancelled") {
    throw new Error("Không thể bàn giao hồ sơ đã hủy.");
  }

  const taskList = (tasks ?? []) as Pick<
    WorkOrderTask,
    "id" | "task_status" | "qc_status"
  >[];
  if (taskList.length === 0) {
    throw new Error(
      "Hồ sơ chưa có hạng mục sửa chữa nào. Hãy lập lệnh sửa chữa và hoàn tất QC trước khi bàn giao."
    );
  }

  const unfinishedCount = taskList.filter(
    (t) => t.task_status !== "completed" || t.qc_status !== "passed"
  ).length;
  if (unfinishedCount > 0) {
    throw new Error(
      `Còn ${unfinishedCount} hạng mục chưa hoàn tất sửa chữa hoặc chưa đạt kiểm tra chất lượng (QC).`
    );
  }

  const { data: updatedRo, error: upErr } = await supabase
    .from("repair_orders")
    .update({
      status: "delivered",
      delivered_at: now,
      handover_receiver_name: input.handover_receiver_name,
      handover_odometer_km: input.handover_odometer_km,
      handover_notes: input.handover_notes ?? null,
    })
    .eq("id", repairOrderId)
    .select("*")
    .single();

  if (upErr) throw new Error(upErr.message);

  const { data: veh } = await supabase
    .from("vehicles")
    .select("id, last_odometer_km")
    .eq("id", ro.vehicle_id)
    .single();

  if (
    veh &&
    (veh.last_odometer_km === null ||
      input.handover_odometer_km > Number(veh.last_odometer_km))
  ) {
    await supabase
      .from("vehicles")
      .update({ last_odometer_km: input.handover_odometer_km })
      .eq("id", veh.id);
  }

  return updatedRo as RepairOrder;
}
