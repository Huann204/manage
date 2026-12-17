import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normalizeLicensePlate, normalizePhone } from "@/lib/utils/format";
import type { CustomerInput } from "@/lib/validations/foundation";
import type {
  Customer,
  CustomerListItem,
  CustomerWithVehicles,
  Vehicle,
} from "@/types/domain";

function generateNextCustomerCode(existing: Customer[]): string {
  let maxNum = 0;
  for (const c of existing) {
    const match = c.code.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `KH-${String(maxNum + 1).padStart(4, "0")}`;
}

function attachVehiclesToCustomers(
  customers: Customer[],
  vehicles: Vehicle[],
  search?: string
): CustomerListItem[] {
  const byCustomer = new Map<string, Vehicle[]>();
  for (const v of vehicles) {
    const list = byCustomer.get(v.customer_id) ?? [];
    list.push(v);
    byCustomer.set(v.customer_id, list);
  }

  const enriched: CustomerListItem[] = customers.map((c) => {
    const owned = byCustomer.get(c.id) ?? [];
    return {
      ...c,
      vehicle_count: owned.length,
      vehicles: owned.map((v) => ({
        id: v.id,
        license_plate: v.license_plate,
        brand: v.brand,
        model: v.model,
        year: v.year,
      })),
    };
  });

  const q = search?.trim().toLowerCase();
  if (!q) {
    return enriched.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  const qPlate = normalizeLicensePlate(q);
  return enriched
    .filter((c) => {
      const hitCustomer =
        c.full_name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.address ?? "").toLowerCase().includes(q);
      if (hitCustomer) return true;

      const owned = byCustomer.get(c.id) ?? [];
      return owned.some(
        (v) =>
          v.license_plate.toLowerCase().includes(q) ||
          (qPlate.length >= 2 && v.license_plate_norm.includes(qPlate)) ||
          v.brand.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function listCustomers(search?: string): Promise<CustomerListItem[]> {
  const supabase = await createSupabaseServerClient();
  const [{ data: customers, error: cErr }, { data: vehicles, error: vErr }] =
    await Promise.all([
      supabase
        .from("customers")
        .select("*")
        .order("updated_at", { ascending: false }),
      supabase.from("vehicles").select("*"),
    ]);

  if (cErr) throw new Error(cErr.message);
  if (vErr) throw new Error(vErr.message);

  return attachVehiclesToCustomers(
    (customers ?? []) as Customer[],
    (vehicles ?? []) as Vehicle[],
    search
  );
}

export async function getCustomerById(
  id: string
): Promise<CustomerWithVehicles | null> {
  const supabase = await createSupabaseServerClient();
  const [{ data: customer, error: cErr }, { data: vehicles, error: vErr }] =
    await Promise.all([
      supabase.from("customers").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("vehicles")
        .select("*")
        .eq("customer_id", id)
        .order("updated_at", { ascending: false }),
    ]);

  if (cErr) throw new Error(cErr.message);
  if (vErr) throw new Error(vErr.message);
  if (!customer) return null;

  return {
    ...(customer as Customer),
    vehicles: (vehicles ?? []) as Vehicle[],
  };
}

export async function createCustomer(input: CustomerInput): Promise<Customer> {
  const normalizedPhone = normalizePhone(input.phone);

  const supabase = await createSupabaseServerClient();
  const { data: existingList, error: listErr } = await supabase
    .from("customers")
    .select("id, code, full_name, phone");
  if (listErr) throw new Error(listErr.message);

  const dup = (existingList ?? []).find((c) => c.phone === normalizedPhone);
  if (dup) {
    throw new Error(
      `Số điện thoại ${normalizedPhone} đã thuộc về khách hàng ${dup.full_name} (${dup.code}).`
    );
  }

  const nextCode = generateNextCustomerCode((existingList ?? []) as Customer[]);
  const { data, error } = await supabase
    .from("customers")
    .insert({
      code: nextCode,
      full_name: input.full_name,
      phone: normalizedPhone,
      email: input.email ?? null,
      address: input.address ?? null,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Customer;
}

export async function updateCustomer(
  id: string,
  input: CustomerInput
): Promise<Customer> {
  const normalizedPhone = normalizePhone(input.phone);

  const supabase = await createSupabaseServerClient();
  const { data: dup } = await supabase
    .from("customers")
    .select("id, code, full_name")
    .eq("phone", normalizedPhone)
    .neq("id", id)
    .maybeSingle();

  if (dup) {
    throw new Error(
      `Số điện thoại ${normalizedPhone} đã thuộc về khách hàng ${dup.full_name} (${dup.code}).`
    );
  }

  const { data, error } = await supabase
    .from("customers")
    .update({
      full_name: input.full_name,
      phone: normalizedPhone,
      email: input.email ?? null,
      address: input.address ?? null,
      notes: input.notes ?? null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Customer;
}
