import { ServicesCatalogClient } from "@/components/catalog/ServicesCatalogClient";
import { listServices } from "@/lib/repositories/catalog-repo";

export const dynamic = "force-dynamic";

export default async function ServicesCatalogPage() {
  const services = await listServices();
  return <ServicesCatalogClient initialServices={services} />;
}
