import { redirect } from "next/navigation";
import { PartsCatalogClient } from "@/components/catalog/PartsCatalogClient";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { listParts } from "@/lib/repositories/catalog-repo";

export const dynamic = "force-dynamic";

export default async function PartsCatalogPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/catalog/parts");

  const parts = await listParts();
  return (
    <PartsCatalogClient
      initialParts={parts}
      canManage={hasPermission(user.role, "catalog:manage")}
    />
  );
}
