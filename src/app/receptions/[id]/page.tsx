import { notFound, redirect } from "next/navigation";
import { ReceptionDetailClient } from "@/components/receptions/ReceptionDetailClient";
import { getCurrentUser } from "@/lib/auth/session";
import { getRepairOrderWorkspaceData } from "@/lib/repositories/receptions-repo";

export const dynamic = "force-dynamic";

export default async function ReceptionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, workspace] = await Promise.all([
    getCurrentUser(),
    getRepairOrderWorkspaceData(id),
  ]);

  if (!user) {
    redirect(`/login?next=/receptions/${id}`);
  }

  if (!workspace) {
    notFound();
  }

  return (
    <ReceptionDetailClient
      detail={workspace.detail}
      services={workspace.services}
      parts={workspace.parts}
      technicians={workspace.technicians}
      userRole={user.role}
    />
  );
}
