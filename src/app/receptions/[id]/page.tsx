import { notFound, redirect } from "next/navigation";
import { ReceptionDetailClient } from "@/components/receptions/ReceptionDetailClient";
import { getCurrentUser } from "@/lib/auth/session";
import { listParts, listServices } from "@/lib/repositories/catalog-repo";
import { getRepairOrderDetail } from "@/lib/repositories/receptions-repo";
import { listTechnicians } from "@/lib/repositories/work-orders-repo";

export const dynamic = "force-dynamic";

export default async function ReceptionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=/receptions/${id}`);
  }

  const [detail, services, parts, technicians] = await Promise.all([
    getRepairOrderDetail(id),
    listServices(),
    listParts(),
    listTechnicians(),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <ReceptionDetailClient
      detail={detail}
      services={services}
      parts={parts}
      technicians={technicians}
      userRole={user.role}
    />
  );
}
