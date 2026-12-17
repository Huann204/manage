import { redirect } from "next/navigation";
import { ServicesCatalogClient } from "@/components/catalog/ServicesCatalogClient";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { listServices } from "@/lib/repositories/catalog-repo";

export const dynamic = "force-dynamic";

export default async function ServicesCatalogPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/catalog/services");

  const services = await listServices();
  return (
    <ServicesCatalogClient
      initialServices={services}
      canManage={hasPermission(user.role, "catalog:manage")}
    />
  );
}
