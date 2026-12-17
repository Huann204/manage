import { PartsCatalogClient } from "@/components/catalog/PartsCatalogClient";
import { listParts } from "@/lib/repositories/catalog-repo";

export const dynamic = "force-dynamic";

export default async function PartsCatalogPage() {
  const parts = await listParts();
  return <PartsCatalogClient initialParts={parts} />;
}
