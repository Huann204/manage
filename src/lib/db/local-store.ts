import { promises as fs } from "node:fs";
import path from "node:path";
import {
  createInitialSeedData,
  type LocalStoreData,
} from "@/lib/seed/foundation-seed";

const STORE_DIR = path.join(process.cwd(), ".local-db");
const STORE_PATH = path.join(STORE_DIR, "store.json");

export async function readLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    const seed = createInitialSeedData();
    return {
      customers: Array.isArray(parsed.customers) ? parsed.customers : seed.customers,
      vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : seed.vehicles,
      services: Array.isArray(parsed.services) ? parsed.services : seed.services,
      parts: Array.isArray(parsed.parts) ? parsed.parts : seed.parts,
      appointments: Array.isArray(parsed.appointments)
        ? parsed.appointments
        : seed.appointments,
      repairOrders: Array.isArray(parsed.repairOrders)
        ? parsed.repairOrders
        : seed.repairOrders,
      inspectionItems: Array.isArray(parsed.inspectionItems)
        ? parsed.inspectionItems
        : seed.inspectionItems,
      quotations: Array.isArray(parsed.quotations)
        ? parsed.quotations
        : seed.quotations,
      quotationItems: Array.isArray(parsed.quotationItems)
        ? parsed.quotationItems
        : seed.quotationItems,
      technicians: Array.isArray(parsed.technicians)
        ? parsed.technicians
        : seed.technicians,
      workOrderTasks: Array.isArray(parsed.workOrderTasks)
        ? parsed.workOrderTasks
        : seed.workOrderTasks,
      payments: Array.isArray(parsed.payments) ? parsed.payments : seed.payments,
      cashflowTransactions: Array.isArray(parsed.cashflowTransactions)
        ? parsed.cashflowTransactions
        : seed.cashflowTransactions,
    };
  } catch {
    const initial = createInitialSeedData();
    await writeLocalStore(initial);
    return initial;
  }
}

export async function writeLocalStore(data: LocalStoreData): Promise<void> {
  await fs.mkdir(STORE_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export async function resetLocalStore(): Promise<LocalStoreData> {
  const fresh = createInitialSeedData();
  await writeLocalStore(fresh);
  return fresh;
}
