import { randomUUID } from "node:crypto";
import { readLocalStore, writeLocalStore } from "@/lib/db/local-store";
import { resolvePaymentStatus } from "@/lib/repositories/finance-repo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeLicensePlate } from "@/lib/utils/format";
import type {
  CreateQuotationInput,
  QuotationItemInput,
} from "@/lib/validations/workshop";
import type {
  ApprovalStatus,
  Customer,
  PartCatalogItem,
  Quotation,
  QuotationItem,
  QuotationListItem,
  QuotationStatus,
  QuotationWithItems,
  RepairOrder,
  ServiceCatalogItem,
  Vehicle,
} from "@/types/domain";

export interface QuotationFilterParams {
  search?: string;
  status?: QuotationStatus | "ALL";
  kind?: "ALL" | "MAIN" | "SUPPLEMENTARY";
}

function generateNextQuotationCode(existing: Quotation[]): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prefix = `BG-${ym}-`;
  let maxSeq = 0;
  for (const q of existing) {
    if (q.code.startsWith(prefix)) {
      const n = Number(q.code.slice(prefix.length));
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

function normalizeQuotation(raw: Quotation): Quotation {
  return {
    ...raw,
    total_quoted: Number(raw.total_quoted),
    total_approved: Number(raw.total_approved),
  };
}

function normalizeQuotationItem(raw: QuotationItem): QuotationItem {
  return {
    ...raw,
    quantity: Number(raw.quantity),
    unit_price: Number(raw.unit_price),
    line_total: Number(raw.line_total),
  };
}

async function recalculateQuotationAndOrderTotals(
  quotationId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const qIdx = store.quotations.findIndex((q) => q.id === quotationId);
    if (qIdx === -1) return;

    const items = store.quotationItems.filter(
      (i) => i.quotation_id === quotationId
    );
    const totalQuoted = items.reduce((sum, i) => sum + Number(i.line_total), 0);
    const totalApproved = items
      .filter((i) => i.approval_status === "approved")
      .reduce((sum, i) => sum + Number(i.line_total), 0);

    const allResolved =
      items.length > 0 && items.every((i) => i.approval_status !== "pending");
    const hasPending = items.some((i) => i.approval_status === "pending");

    let nextStatus = store.quotations[qIdx].status;
    if (allResolved) {
      nextStatus = "finalized";
    } else if (nextStatus === "finalized" && hasPending) {
      nextStatus = "sent";
    }

    const now = new Date().toISOString();
    store.quotations[qIdx] = {
      ...store.quotations[qIdx],
      total_quoted: totalQuoted,
      total_approved: totalApproved,
      status: nextStatus,
      updated_at: now,
    };

    const repairOrderId = store.quotations[qIdx].repair_order_id;
    const roIdx = store.repairOrders.findIndex((r) => r.id === repairOrderId);
    if (roIdx !== -1) {
      const roApprovedTotal = store.quotations
        .filter((q) => q.repair_order_id === repairOrderId)
        .reduce((sum, q) => sum + Number(q.total_approved), 0);
      const paidAmount = Number(store.repairOrders[roIdx].paid_amount);

      store.repairOrders[roIdx] = {
        ...store.repairOrders[roIdx],
        total_amount: roApprovedTotal,
        payment_status: resolvePaymentStatus(roApprovedTotal, paidAmount),
        updated_at: now,
      };
    }

    await writeLocalStore(store);
    return;
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: quotation, error: qErr }, { data: items, error: iErr }] =
    await Promise.all([
      supabase.from("quotations").select("*").eq("id", quotationId).single(),
      supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", quotationId),
    ]);

  if (qErr || !quotation) throw new Error(qErr?.message ?? "Không tìm thấy báo giá.");
  if (iErr) throw new Error(iErr.message);

  const normalizedItems = ((items ?? []) as QuotationItem[]).map(
    normalizeQuotationItem
  );
  const totalQuoted = normalizedItems.reduce((sum, i) => sum + i.line_total, 0);
  const totalApproved = normalizedItems
    .filter((i) => i.approval_status === "approved")
    .reduce((sum, i) => sum + i.line_total, 0);

  const allResolved =
    normalizedItems.length > 0 &&
    normalizedItems.every((i) => i.approval_status !== "pending");
  const hasPending = normalizedItems.some(
    (i) => i.approval_status === "pending"
  );

  let nextStatus = quotation.status as QuotationStatus;
  if (allResolved) {
    nextStatus = "finalized";
  } else if (nextStatus === "finalized" && hasPending) {
    nextStatus = "sent";
  }

  const { error: upQErr } = await supabase
    .from("quotations")
    .update({
      total_quoted: totalQuoted,
      total_approved: totalApproved,
      status: nextStatus,
    })
    .eq("id", quotationId);

  if (upQErr) throw new Error(upQErr.message);

  const [{ data: roQuotes, error: rqErr }, { data: roRow, error: roErr }] =
    await Promise.all([
      supabase
        .from("quotations")
        .select("total_approved")
        .eq("repair_order_id", quotation.repair_order_id),
      supabase
        .from("repair_orders")
        .select("paid_amount")
        .eq("id", quotation.repair_order_id)
        .single(),
    ]);

  if (rqErr) throw new Error(rqErr.message);
  if (roErr) throw new Error(roErr.message);

  const roApprovedTotal = (roQuotes ?? []).reduce(
    (sum, q) => sum + Number(q.total_approved),
    0
  );
  const paidAmount = Number(roRow?.paid_amount ?? 0);

  const { error: upRoErr } = await supabase
    .from("repair_orders")
    .update({
      total_amount: roApprovedTotal,
      payment_status: resolvePaymentStatus(roApprovedTotal, paidAmount),
    })
    .eq("id", quotation.repair_order_id);

  if (upRoErr) throw new Error(upRoErr.message);
}

export async function listQuotationsByRepairOrder(
  repairOrderId: string
): Promise<QuotationWithItems[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return store.quotations
      .filter((q) => q.repair_order_id === repairOrderId)
      .sort((a, b) => a.version_number - b.version_number)
      .map((q) => ({
        ...normalizeQuotation(q),
        items: store.quotationItems
          .filter((item) => item.quotation_id === q.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map(normalizeQuotationItem),
      }));
  }

  const supabase = await createSupabaseServerClient();
  const { data: quotations, error: qErr } = await supabase
    .from("quotations")
    .select("*")
    .eq("repair_order_id", repairOrderId)
    .order("version_number", { ascending: true });

  if (qErr) throw new Error(qErr.message);
  const qList = ((quotations ?? []) as Quotation[]).map(normalizeQuotation);
  if (qList.length === 0) return [];

  const qIds = qList.map((q) => q.id);
  const { data: items, error: iErr } = await supabase
    .from("quotation_items")
    .select("*")
    .in("quotation_id", qIds)
    .order("created_at", { ascending: true });

  if (iErr) throw new Error(iErr.message);

  const byQuote = new Map<string, QuotationItem[]>();
  for (const raw of (items ?? []) as QuotationItem[]) {
    const item = normalizeQuotationItem(raw);
    const arr = byQuote.get(item.quotation_id) ?? [];
    arr.push(item);
    byQuote.set(item.quotation_id, arr);
  }

  return qList.map((q) => ({
    ...q,
    items: byQuote.get(q.id) ?? [],
  }));
}

export async function listQuotations(
  filters?: QuotationFilterParams
): Promise<QuotationListItem[]> {
  let quotations: Quotation[];
  let items: QuotationItem[];
  let repairOrders: RepairOrder[];
  let customers: Customer[];
  let vehicles: Vehicle[];

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    quotations = store.quotations;
    items = store.quotationItems;
    repairOrders = store.repairOrders;
    customers = store.customers;
    vehicles = store.vehicles;
  } else {
    const supabase = await createSupabaseServerClient();
    const [qRes, iRes, roRes, cRes, vRes] = await Promise.all([
      supabase
        .from("quotations")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("quotation_items").select("*"),
      supabase
        .from("repair_orders")
        .select("id, code, status, odometer_km, customer_id, vehicle_id"),
      supabase.from("customers").select("id, code, full_name, phone"),
      supabase
        .from("vehicles")
        .select("id, license_plate, brand, model, year"),
    ]);

    if (qRes.error) throw new Error(qRes.error.message);
    if (iRes.error) throw new Error(iRes.error.message);
    if (roRes.error) throw new Error(roRes.error.message);
    if (cRes.error) throw new Error(cRes.error.message);
    if (vRes.error) throw new Error(vRes.error.message);

    quotations = (qRes.data ?? []) as Quotation[];
    items = (iRes.data ?? []) as QuotationItem[];
    repairOrders = (roRes.data ?? []) as RepairOrder[];
    customers = (cRes.data ?? []) as Customer[];
    vehicles = (vRes.data ?? []) as Vehicle[];
  }

  const roMap = new Map(repairOrders.map((r) => [r.id, r]));
  const cMap = new Map(customers.map((c) => [c.id, c]));
  const vMap = new Map(vehicles.map((v) => [v.id, v]));

  const statsMap = new Map<
    string,
    { total: number; approved: number; rejected: number; pending: number }
  >();
  for (const item of items) {
    const cur = statsMap.get(item.quotation_id) ?? {
      total: 0,
      approved: 0,
      rejected: 0,
      pending: 0,
    };
    cur.total += 1;
    if (item.approval_status === "approved") cur.approved += 1;
    else if (item.approval_status === "rejected") cur.rejected += 1;
    else cur.pending += 1;
    statsMap.set(item.quotation_id, cur);
  }

  const list: QuotationListItem[] = quotations.map((rawQ) => {
    const q = normalizeQuotation(rawQ);
    const ro = roMap.get(q.repair_order_id);
    const cust = ro ? cMap.get(ro.customer_id) : undefined;
    const veh = ro ? vMap.get(ro.vehicle_id) : undefined;
    const counts = statsMap.get(q.id) ?? {
      total: 0,
      approved: 0,
      rejected: 0,
      pending: 0,
    };

    return {
      ...q,
      item_count: counts.total,
      approved_count: counts.approved,
      rejected_count: counts.rejected,
      pending_count: counts.pending,
      repair_order: ro
        ? {
            id: ro.id,
            code: ro.code,
            status: ro.status,
            odometer_km: ro.odometer_km,
          }
        : {
            id: q.repair_order_id,
            code: "N/A",
            status: "quoted",
            odometer_km: 0,
          },
      customer: cust
        ? {
            id: cust.id,
            code: cust.code,
            full_name: cust.full_name,
            phone: cust.phone,
          }
        : {
            id: "",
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
            id: "",
            license_plate: "N/A",
            brand: "",
            model: "",
            year: null,
          },
    };
  });

  const qSearch = filters?.search?.trim().toLowerCase();
  const qPlate = qSearch ? normalizeLicensePlate(qSearch) : "";
  const statusFilter = filters?.status ?? "ALL";
  const kindFilter = filters?.kind ?? "ALL";

  return list
    .filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (kindFilter === "MAIN" && item.is_supplementary) return false;
      if (kindFilter === "SUPPLEMENTARY" && !item.is_supplementary) return false;
      if (!qSearch) return true;

      return (
        item.code.toLowerCase().includes(qSearch) ||
        item.title.toLowerCase().includes(qSearch) ||
        item.repair_order.code.toLowerCase().includes(qSearch) ||
        item.customer.full_name.toLowerCase().includes(qSearch) ||
        item.customer.phone.includes(qSearch) ||
        item.vehicle.license_plate.toLowerCase().includes(qSearch) ||
        (qPlate.length >= 2 &&
          normalizeLicensePlate(item.vehicle.license_plate).includes(qPlate))
      );
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export interface QuotationExportBundle {
  quotation: QuotationWithItems;
  repairOrder: RepairOrder;
  customer: Customer;
  vehicle: Vehicle;
}

export async function getQuotationForExport(
  quotationId: string
): Promise<QuotationExportBundle | null> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const rawQ = store.quotations.find((q) => q.id === quotationId);
    if (!rawQ) return null;

    const ro = store.repairOrders.find((r) => r.id === rawQ.repair_order_id);
    if (!ro) return null;

    const customer = store.customers.find((c) => c.id === ro.customer_id);
    const vehicle = store.vehicles.find((v) => v.id === ro.vehicle_id);
    if (!customer || !vehicle) return null;

    const items = store.quotationItems
      .filter((i) => i.quotation_id === quotationId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map(normalizeQuotationItem);

    return {
      quotation: { ...normalizeQuotation(rawQ), items },
      repairOrder: {
        ...ro,
        total_amount: Number(ro.total_amount),
        paid_amount: Number(ro.paid_amount),
      },
      customer,
      vehicle,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: rawQ, error: qErr } = await supabase
    .from("quotations")
    .select("*")
    .eq("id", quotationId)
    .maybeSingle();

  if (qErr) throw new Error(qErr.message);
  if (!rawQ) return null;

  const [{ data: ro, error: rErr }, { data: items, error: iErr }] =
    await Promise.all([
      supabase
        .from("repair_orders")
        .select("*")
        .eq("id", rawQ.repair_order_id)
        .single(),
      supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", quotationId)
        .order("created_at", { ascending: true }),
    ]);

  if (rErr || !ro) throw new Error(rErr?.message ?? "Không tìm thấy hồ sơ xe.");
  if (iErr) throw new Error(iErr.message);

  const [{ data: customer, error: cErr }, { data: vehicle, error: vErr }] =
    await Promise.all([
      supabase.from("customers").select("*").eq("id", ro.customer_id).single(),
      supabase.from("vehicles").select("*").eq("id", ro.vehicle_id).single(),
    ]);

  if (cErr || !customer) throw new Error(cErr?.message ?? "Thiếu thông tin khách.");
  if (vErr || !vehicle) throw new Error(vErr?.message ?? "Thiếu thông tin xe.");

  return {
    quotation: {
      ...normalizeQuotation(rawQ as Quotation),
      items: ((items ?? []) as QuotationItem[]).map(normalizeQuotationItem),
    },
    repairOrder: {
      ...(ro as RepairOrder),
      total_amount: Number(ro.total_amount),
      paid_amount: Number(ro.paid_amount),
    },
    customer: customer as Customer,
    vehicle: vehicle as Vehicle,
  };
}

export async function createQuotation(
  input: CreateQuotationInput
): Promise<Quotation> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const roIdx = store.repairOrders.findIndex(
      (r) => r.id === input.repair_order_id
    );
    if (roIdx === -1) {
      throw new Error("Không tìm thấy hồ sơ lượt xe để lập báo giá.");
    }

    const existingForOrder = store.quotations.filter(
      (q) => q.repair_order_id === input.repair_order_id
    );
    const nextVersion =
      existingForOrder.reduce((m, q) => Math.max(m, q.version_number), 0) + 1;
    const isSupplementary = nextVersion > 1;

    const now = new Date().toISOString();
    const newQuote: Quotation = {
      id: randomUUID(),
      code: generateNextQuotationCode(store.quotations),
      repair_order_id: input.repair_order_id,
      version_number: nextVersion,
      is_supplementary: isSupplementary,
      title: input.title,
      status: "draft",
      total_quoted: 0,
      total_approved: 0,
      notes: input.notes ?? null,
      created_at: now,
      updated_at: now,
    };

    store.quotations.push(newQuote);

    if (input.import_from_inspection && !isSupplementary) {
      const inspItems = store.inspectionItems.filter(
        (i) => i.repair_order_id === input.repair_order_id
      );
      const svcMap = new Map(store.services.map((s) => [s.id, s]));
      const partMap = new Map(store.parts.map((p) => [p.id, p]));

      for (const insp of inspItems) {
        if (insp.suggested_service_id) {
          const svc = svcMap.get(insp.suggested_service_id);
          if (svc) {
            store.quotationItems.push({
              id: randomUUID(),
              quotation_id: newQuote.id,
              item_type: "service",
              service_id: svc.id,
              part_id: null,
              item_code: svc.service_code,
              item_name: svc.name,
              unit: "Lần",
              quantity: 1,
              unit_price: svc.standard_price,
              line_total: svc.standard_price,
              approval_status: "pending",
              approval_note: null,
              approved_at: null,
              created_at: now,
              updated_at: now,
            });
          }
        }
        if (insp.suggested_part_id) {
          const part = partMap.get(insp.suggested_part_id);
          if (part) {
            store.quotationItems.push({
              id: randomUUID(),
              quotation_id: newQuote.id,
              item_type: "part",
              service_id: null,
              part_id: part.id,
              item_code: part.part_code,
              item_name: part.name,
              unit: part.unit,
              quantity: 1,
              unit_price: part.reference_price,
              line_total: part.reference_price,
              approval_status: "pending",
              approval_note: null,
              approved_at: null,
              created_at: now,
              updated_at: now,
            });
          }
        }
      }
    }

    if (
      store.repairOrders[roIdx].status === "received" ||
      store.repairOrders[roIdx].status === "inspecting"
    ) {
      store.repairOrders[roIdx] = {
        ...store.repairOrders[roIdx],
        status: "quoted",
        updated_at: now,
      };
    }

    await writeLocalStore(store);
    await recalculateQuotationAndOrderTotals(newQuote.id);
    const updatedStore = await readLocalStore();
    return updatedStore.quotations.find((q) => q.id === newQuote.id) ?? newQuote;
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: ro, error: roErr }, { data: allCodes, error: cErr }, { data: orderQuotes, error: oqErr }] =
    await Promise.all([
      supabase
        .from("repair_orders")
        .select("id, status")
        .eq("id", input.repair_order_id)
        .single(),
      supabase.from("quotations").select("code"),
      supabase
        .from("quotations")
        .select("version_number")
        .eq("repair_order_id", input.repair_order_id),
    ]);

  if (roErr || !ro) {
    throw new Error("Không tìm thấy hồ sơ lượt xe để lập báo giá.");
  }
  if (cErr) throw new Error(cErr.message);
  if (oqErr) throw new Error(oqErr.message);

  const nextVersion =
    (orderQuotes ?? []).reduce(
      (m, q) => Math.max(m, Number(q.version_number)),
      0
    ) + 1;
  const isSupplementary = nextVersion > 1;
  const code = generateNextQuotationCode((allCodes ?? []) as Quotation[]);

  const { data: created, error: insErr } = await supabase
    .from("quotations")
    .insert({
      code,
      repair_order_id: input.repair_order_id,
      version_number: nextVersion,
      is_supplementary: isSupplementary,
      title: input.title,
      status: "draft",
      total_quoted: 0,
      total_approved: 0,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (insErr) throw new Error(insErr.message);

  if (input.import_from_inspection && !isSupplementary) {
    const [{ data: inspItems }, { data: services }, { data: parts }] =
      await Promise.all([
        supabase
          .from("inspection_items")
          .select("suggested_service_id, suggested_part_id")
          .eq("repair_order_id", input.repair_order_id),
        supabase.from("service_catalog").select("*"),
        supabase.from("part_catalog").select("*"),
      ]);

    const svcMap = new Map(
      ((services ?? []) as ServiceCatalogItem[]).map((s) => [s.id, s])
    );
    const partMap = new Map(
      ((parts ?? []) as PartCatalogItem[]).map((p) => [p.id, p])
    );

    const rowsToInsert: Array<Record<string, unknown>> = [];
    for (const insp of inspItems ?? []) {
      if (insp.suggested_service_id) {
        const svc = svcMap.get(insp.suggested_service_id);
        if (svc) {
          const price = Number(svc.standard_price);
          rowsToInsert.push({
            quotation_id: created.id,
            item_type: "service",
            service_id: svc.id,
            part_id: null,
            item_code: svc.service_code,
            item_name: svc.name,
            unit: "Lần",
            quantity: 1,
            unit_price: price,
            line_total: price,
            approval_status: "pending",
          });
        }
      }
      if (insp.suggested_part_id) {
        const part = partMap.get(insp.suggested_part_id);
        if (part) {
          const price = Number(part.reference_price);
          rowsToInsert.push({
            quotation_id: created.id,
            item_type: "part",
            service_id: null,
            part_id: part.id,
            item_code: part.part_code,
            item_name: part.name,
            unit: part.unit,
            quantity: 1,
            unit_price: price,
            line_total: price,
            approval_status: "pending",
          });
        }
      }
    }

    if (rowsToInsert.length > 0) {
      const { error: itemInsErr } = await supabase
        .from("quotation_items")
        .insert(rowsToInsert);
      if (itemInsErr) throw new Error(itemInsErr.message);
    }
  }

  if (ro.status === "received" || ro.status === "inspecting") {
    await supabase
      .from("repair_orders")
      .update({ status: "quoted" })
      .eq("id", input.repair_order_id);
  }

  await recalculateQuotationAndOrderTotals(created.id);
  const { data: refreshed } = await supabase
    .from("quotations")
    .select("*")
    .eq("id", created.id)
    .single();

  return normalizeQuotation((refreshed ?? created) as Quotation);
}

export async function addQuotationItem(
  quotationId: string,
  input: QuotationItemInput
): Promise<QuotationItem> {
  const lineTotal = Math.round(input.quantity * input.unit_price);

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const quote = store.quotations.find((q) => q.id === quotationId);
    if (!quote) throw new Error("Không tìm thấy phiếu báo giá.");

    const now = new Date().toISOString();
    const created: QuotationItem = {
      id: randomUUID(),
      quotation_id: quotationId,
      item_type: input.item_type,
      service_id: input.item_type === "service" ? input.service_id ?? null : null,
      part_id: input.item_type === "part" ? input.part_id ?? null : null,
      item_code: input.item_code,
      item_name: input.item_name,
      unit: input.unit,
      quantity: input.quantity,
      unit_price: input.unit_price,
      line_total: lineTotal,
      approval_status: "pending",
      approval_note: null,
      approved_at: null,
      created_at: now,
      updated_at: now,
    };

    store.quotationItems.push(created);
    await writeLocalStore(store);
    await recalculateQuotationAndOrderTotals(quotationId);
    return created;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("quotation_items")
    .insert({
      quotation_id: quotationId,
      item_type: input.item_type,
      service_id: input.item_type === "service" ? input.service_id ?? null : null,
      part_id: input.item_type === "part" ? input.part_id ?? null : null,
      item_code: input.item_code,
      item_name: input.item_name,
      unit: input.unit,
      quantity: input.quantity,
      unit_price: input.unit_price,
      line_total: lineTotal,
      approval_status: "pending",
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  await recalculateQuotationAndOrderTotals(quotationId);
  return normalizeQuotationItem(data as QuotationItem);
}

export async function updateQuotationItem(
  quotationId: string,
  itemId: string,
  input: QuotationItemInput
): Promise<QuotationItem> {
  const lineTotal = Math.round(input.quantity * input.unit_price);

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.quotationItems.findIndex(
      (i) => i.id === itemId && i.quotation_id === quotationId
    );
    if (idx === -1) throw new Error("Không tìm thấy hạng mục báo giá.");

    const updated: QuotationItem = {
      ...store.quotationItems[idx],
      item_type: input.item_type,
      service_id: input.item_type === "service" ? input.service_id ?? null : null,
      part_id: input.item_type === "part" ? input.part_id ?? null : null,
      item_code: input.item_code,
      item_name: input.item_name,
      unit: input.unit,
      quantity: input.quantity,
      unit_price: input.unit_price,
      line_total: lineTotal,
      updated_at: new Date().toISOString(),
    };

    store.quotationItems[idx] = updated;
    await writeLocalStore(store);
    await recalculateQuotationAndOrderTotals(quotationId);
    return updated;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("quotation_items")
    .update({
      item_type: input.item_type,
      service_id: input.item_type === "service" ? input.service_id ?? null : null,
      part_id: input.item_type === "part" ? input.part_id ?? null : null,
      item_code: input.item_code,
      item_name: input.item_name,
      unit: input.unit,
      quantity: input.quantity,
      unit_price: input.unit_price,
      line_total: lineTotal,
    })
    .eq("id", itemId)
    .eq("quotation_id", quotationId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  await recalculateQuotationAndOrderTotals(quotationId);
  return normalizeQuotationItem(data as QuotationItem);
}

export async function deleteQuotationItem(
  quotationId: string,
  itemId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    store.quotationItems = store.quotationItems.filter(
      (i) => !(i.id === itemId && i.quotation_id === quotationId)
    );
    await writeLocalStore(store);
    await recalculateQuotationAndOrderTotals(quotationId);
    return;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("quotation_items")
    .delete()
    .eq("id", itemId)
    .eq("quotation_id", quotationId);

  if (error) throw new Error(error.message);
  await recalculateQuotationAndOrderTotals(quotationId);
}

export async function updateQuotationItemApproval(
  quotationId: string,
  itemId: string,
  approvalStatus: ApprovalStatus,
  approvalNote?: string | null
): Promise<QuotationItem> {
  const approvedAt =
    approvalStatus === "pending" ? null : new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.quotationItems.findIndex(
      (i) => i.id === itemId && i.quotation_id === quotationId
    );
    if (idx === -1) throw new Error("Không tìm thấy hạng mục báo giá.");

    const updated: QuotationItem = {
      ...store.quotationItems[idx],
      approval_status: approvalStatus,
      approval_note:
        approvalNote !== undefined
          ? approvalNote
          : store.quotationItems[idx].approval_note,
      approved_at: approvedAt,
      updated_at: new Date().toISOString(),
    };

    store.quotationItems[idx] = updated;
    await writeLocalStore(store);
    await recalculateQuotationAndOrderTotals(quotationId);
    return updated;
  }

  const supabase = await createSupabaseServerClient();
  const patch: Record<string, unknown> = {
    approval_status: approvalStatus,
    approved_at: approvedAt,
  };
  if (approvalNote !== undefined) {
    patch.approval_note = approvalNote;
  }

  const { data, error } = await supabase
    .from("quotation_items")
    .update(patch)
    .eq("id", itemId)
    .eq("quotation_id", quotationId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  await recalculateQuotationAndOrderTotals(quotationId);
  return normalizeQuotationItem(data as QuotationItem);
}

export async function updateQuotationStatus(
  quotationId: string,
  status: QuotationStatus
): Promise<Quotation> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.quotations.findIndex((q) => q.id === quotationId);
    if (idx === -1) throw new Error("Không tìm thấy báo giá.");

    store.quotations[idx] = {
      ...store.quotations[idx],
      status,
      updated_at: new Date().toISOString(),
    };
    await writeLocalStore(store);
    return normalizeQuotation(store.quotations[idx]);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("quotations")
    .update({ status })
    .eq("id", quotationId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return normalizeQuotation(data as Quotation);
}
