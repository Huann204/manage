import { randomUUID } from "node:crypto";
import { readLocalStore, writeLocalStore } from "@/lib/db/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  formatLicensePlateDisplay,
  normalizeLicensePlate,
} from "@/lib/utils/format";
import type { VehicleInput } from "@/lib/validations/foundation";
import type { Customer, Vehicle, VehicleWithCustomer } from "@/types/domain";

export interface VehicleFilterParams {
  search?: string;
  brand?: string;
}

function attachCustomersToVehicles(
  vehicles: Vehicle[],
  customers: Customer[],
  filters?: VehicleFilterParams
): VehicleWithCustomer[] {
  const customerMap = new Map<string, Customer>();
  for (const c of customers) {
    customerMap.set(c.id, c);
  }

  const joined: VehicleWithCustomer[] = vehicles.map((v) => {
    const owner = customerMap.get(v.customer_id);
    return {
      ...v,
      customer: owner
        ? {
            id: owner.id,
            code: owner.code,
            full_name: owner.full_name,
            phone: owner.phone,
          }
        : {
            id: v.customer_id,
            code: "N/A",
            full_name: "Khách không xác định",
            phone: "",
          },
    };
  });

  const q = filters?.search?.trim().toLowerCase();
  const qNorm = q ? normalizeLicensePlate(q) : "";
  const brandFilter = filters?.brand?.trim();

  return joined
    .filter((v) => {
      if (brandFilter && brandFilter !== "ALL" && v.brand !== brandFilter) {
        return false;
      }
      if (!q) return true;

      return (
        v.license_plate.toLowerCase().includes(q) ||
        (qNorm.length >= 2 && v.license_plate_norm.includes(qNorm)) ||
        v.brand.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        (v.vin ?? "").toLowerCase().includes(q) ||
        v.customer.full_name.toLowerCase().includes(q) ||
        v.customer.phone.includes(q)
      );
    })
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function listVehicles(
  filters?: VehicleFilterParams
): Promise<VehicleWithCustomer[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return attachCustomersToVehicles(store.vehicles, store.customers, filters);
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: vehicles, error: vErr }, { data: customers, error: cErr }] =
    await Promise.all([
      supabase.from("vehicles").select("*").order("updated_at", { ascending: false }),
      supabase.from("customers").select("*"),
    ]);

  if (vErr) throw new Error(vErr.message);
  if (cErr) throw new Error(cErr.message);

  return attachCustomersToVehicles(
    (vehicles ?? []) as Vehicle[],
    (customers ?? []) as Customer[],
    filters
  );
}

export async function createVehicle(
  input: VehicleInput
): Promise<VehicleWithCustomer> {
  const plateNorm = normalizeLicensePlate(input.license_plate);
  const plateDisplay = formatLicensePlateDisplay(input.license_plate);

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const owner = store.customers.find((c) => c.id === input.customer_id);
    if (!owner) {
      throw new Error("Khách hàng sở hữu xe không tồn tại.");
    }

    const dup = store.vehicles.find((v) => v.license_plate_norm === plateNorm);
    if (dup) {
      const dupOwner = store.customers.find((c) => c.id === dup.customer_id);
      throw new Error(
        `Biển số ${dup.license_plate} đã tồn tại trên hệ thống (chủ xe: ${
          dupOwner?.full_name ?? "Không rõ"
        }).`
      );
    }

    const now = new Date().toISOString();
    const created: Vehicle = {
      id: randomUUID(),
      customer_id: input.customer_id,
      license_plate: plateDisplay,
      license_plate_norm: plateNorm,
      brand: input.brand,
      model: input.model,
      year: input.year ?? null,
      color: input.color ?? null,
      vin: input.vin ?? null,
      last_odometer_km: input.last_odometer_km ?? null,
      notes: input.notes ?? null,
      created_at: now,
      updated_at: now,
    };

    store.vehicles.unshift(created);
    await writeLocalStore(store);

    return {
      ...created,
      customer: {
        id: owner.id,
        code: owner.code,
        full_name: owner.full_name,
        phone: owner.phone,
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: dup } = await supabase
    .from("vehicles")
    .select("id, license_plate, customer_id")
    .eq("license_plate_norm", plateNorm)
    .maybeSingle();

  if (dup) {
    throw new Error(
      `Biển số ${dup.license_plate} đã được đăng ký trong hệ thống.`
    );
  }

  const { data: owner, error: ownerErr } = await supabase
    .from("customers")
    .select("id, code, full_name, phone")
    .eq("id", input.customer_id)
    .single();

  if (ownerErr || !owner) {
    throw new Error("Không tìm thấy hồ sơ khách hàng đã chọn.");
  }

  const { data, error } = await supabase
    .from("vehicles")
    .insert({
      customer_id: input.customer_id,
      license_plate: plateDisplay,
      license_plate_norm: plateNorm,
      brand: input.brand,
      model: input.model,
      year: input.year ?? null,
      color: input.color ?? null,
      vin: input.vin ?? null,
      last_odometer_km: input.last_odometer_km ?? null,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  return {
    ...(data as Vehicle),
    customer: owner,
  };
}

export async function updateVehicle(
  id: string,
  input: VehicleInput
): Promise<VehicleWithCustomer> {
  const plateNorm = normalizeLicensePlate(input.license_plate);
  const plateDisplay = formatLicensePlateDisplay(input.license_plate);

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    const idx = store.vehicles.findIndex((v) => v.id === id);
    if (idx === -1) {
      throw new Error("Không tìm thấy thông tin xe cần cập nhật.");
    }

    const owner = store.customers.find((c) => c.id === input.customer_id);
    if (!owner) {
      throw new Error("Khách hàng sở hữu xe không tồn tại.");
    }

    const dup = store.vehicles.find(
      (v) => v.id !== id && v.license_plate_norm === plateNorm
    );
    if (dup) {
      throw new Error(
        `Biển số ${dup.license_plate} đã được gán cho một xe khác.`
      );
    }

    const updated: Vehicle = {
      ...store.vehicles[idx],
      customer_id: input.customer_id,
      license_plate: plateDisplay,
      license_plate_norm: plateNorm,
      brand: input.brand,
      model: input.model,
      year: input.year ?? null,
      color: input.color ?? null,
      vin: input.vin ?? null,
      last_odometer_km: input.last_odometer_km ?? null,
      notes: input.notes ?? null,
      updated_at: new Date().toISOString(),
    };

    store.vehicles[idx] = updated;
    await writeLocalStore(store);

    return {
      ...updated,
      customer: {
        id: owner.id,
        code: owner.code,
        full_name: owner.full_name,
        phone: owner.phone,
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: dup } = await supabase
    .from("vehicles")
    .select("id, license_plate")
    .eq("license_plate_norm", plateNorm)
    .neq("id", id)
    .maybeSingle();

  if (dup) {
    throw new Error(
      `Biển số ${dup.license_plate} đã được gán cho một xe khác.`
    );
  }

  const { data: owner, error: ownerErr } = await supabase
    .from("customers")
    .select("id, code, full_name, phone")
    .eq("id", input.customer_id)
    .single();

  if (ownerErr || !owner) {
    throw new Error("Không tìm thấy hồ sơ khách hàng đã chọn.");
  }

  const { data, error } = await supabase
    .from("vehicles")
    .update({
      customer_id: input.customer_id,
      license_plate: plateDisplay,
      license_plate_norm: plateNorm,
      brand: input.brand,
      model: input.model,
      year: input.year ?? null,
      color: input.color ?? null,
      vin: input.vin ?? null,
      last_odometer_km: input.last_odometer_km ?? null,
      notes: input.notes ?? null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  return {
    ...(data as Vehicle),
    customer: owner,
  };
}
