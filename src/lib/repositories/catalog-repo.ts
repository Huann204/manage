import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  PartCatalogInput,
  ServiceCatalogInput,
} from "@/lib/validations/foundation";
import type { PartCatalogItem, ServiceCatalogItem } from "@/types/domain";

export type CatalogStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export interface CatalogFilterParams {
  search?: string;
  category?: string;
  status?: CatalogStatusFilter;
}

function filterCatalogItems<
  T extends {
    name: string;
    category: string;
    is_active: boolean;
  }
>(
  items: T[],
  getSearchFields: (item: T) => string[],
  filters?: CatalogFilterParams
): T[] {
  const q = filters?.search?.trim().toLowerCase();
  const cat = filters?.category?.trim();
  const status = filters?.status ?? "ALL";

  return items.filter((item) => {
    if (cat && cat !== "ALL" && item.category !== cat) return false;
    if (status === "ACTIVE" && !item.is_active) return false;
    if (status === "INACTIVE" && item.is_active) return false;

    if (!q) return true;
    return getSearchFields(item).some((f) => f.toLowerCase().includes(q));
  });
}

// ==================== DỊCH VỤ ====================

export async function listServices(
  filters?: CatalogFilterParams
): Promise<ServiceCatalogItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("service_catalog")
    .select("*")
    .order("service_code", { ascending: true });

  if (error) throw new Error(error.message);

  const normalized = ((data ?? []) as ServiceCatalogItem[]).map((s) => ({
    ...s,
    standard_price: Number(s.standard_price),
  }));

  return filterCatalogItems(
    normalized,
    (s) => [s.service_code, s.name, s.category, s.description],
    filters
  );
}

export async function createService(
  input: ServiceCatalogInput
): Promise<ServiceCatalogItem> {
  const supabase = await createSupabaseServerClient();
  const { data: dup } = await supabase
    .from("service_catalog")
    .select("id")
    .eq("service_code", input.service_code)
    .maybeSingle();

  if (dup) {
    throw new Error(`Mã dịch vụ ${input.service_code} đã tồn tại.`);
  }

  const { data, error } = await supabase
    .from("service_catalog")
    .insert({
      service_code: input.service_code,
      name: input.name,
      category: input.category,
      description: input.description,
      standard_price: input.standard_price,
      is_active: input.is_active,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return {
    ...(data as ServiceCatalogItem),
    standard_price: Number(data.standard_price),
  };
}

export async function updateService(
  id: string,
  input: ServiceCatalogInput
): Promise<ServiceCatalogItem> {
  const supabase = await createSupabaseServerClient();
  const { data: dup } = await supabase
    .from("service_catalog")
    .select("id")
    .eq("service_code", input.service_code)
    .neq("id", id)
    .maybeSingle();

  if (dup) {
    throw new Error(`Mã dịch vụ ${input.service_code} đã được dùng ở mục khác.`);
  }

  const { data, error } = await supabase
    .from("service_catalog")
    .update({
      service_code: input.service_code,
      name: input.name,
      category: input.category,
      description: input.description,
      standard_price: input.standard_price,
      is_active: input.is_active,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return {
    ...(data as ServiceCatalogItem),
    standard_price: Number(data.standard_price),
  };
}

export async function toggleServiceActive(
  id: string,
  nextActive: boolean
): Promise<ServiceCatalogItem> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("service_catalog")
    .update({ is_active: nextActive })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return {
    ...(data as ServiceCatalogItem),
    standard_price: Number(data.standard_price),
  };
}

// ==================== PHỤ TÙNG ====================

export async function listParts(
  filters?: CatalogFilterParams
): Promise<PartCatalogItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("part_catalog")
    .select("*")
    .order("part_code", { ascending: true });

  if (error) throw new Error(error.message);

  const normalized = ((data ?? []) as PartCatalogItem[]).map((p) => ({
    ...p,
    reference_price: Number(p.reference_price),
  }));

  return filterCatalogItems(
    normalized,
    (p) => [p.part_code, p.name, p.category, p.unit, p.notes ?? ""],
    filters
  );
}

export async function createPart(
  input: PartCatalogInput
): Promise<PartCatalogItem> {
  const supabase = await createSupabaseServerClient();
  const { data: dup } = await supabase
    .from("part_catalog")
    .select("id")
    .eq("part_code", input.part_code)
    .maybeSingle();

  if (dup) {
    throw new Error(`Mã phụ tùng ${input.part_code} đã tồn tại.`);
  }

  const { data, error } = await supabase
    .from("part_catalog")
    .insert({
      part_code: input.part_code,
      name: input.name,
      category: input.category,
      unit: input.unit,
      reference_price: input.reference_price,
      is_active: input.is_active,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return {
    ...(data as PartCatalogItem),
    reference_price: Number(data.reference_price),
  };
}

export async function updatePart(
  id: string,
  input: PartCatalogInput
): Promise<PartCatalogItem> {
  const supabase = await createSupabaseServerClient();
  const { data: dup } = await supabase
    .from("part_catalog")
    .select("id")
    .eq("part_code", input.part_code)
    .neq("id", id)
    .maybeSingle();

  if (dup) {
    throw new Error(`Mã phụ tùng ${input.part_code} đã được dùng ở mục khác.`);
  }

  const { data, error } = await supabase
    .from("part_catalog")
    .update({
      part_code: input.part_code,
      name: input.name,
      category: input.category,
      unit: input.unit,
      reference_price: input.reference_price,
      is_active: input.is_active,
      notes: input.notes ?? null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return {
    ...(data as PartCatalogItem),
    reference_price: Number(data.reference_price),
  };
}

export async function togglePartActive(
  id: string,
  nextActive: boolean
): Promise<PartCatalogItem> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("part_catalog")
    .update({ is_active: nextActive })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return {
    ...(data as PartCatalogItem),
    reference_price: Number(data.reference_price),
  };
}
