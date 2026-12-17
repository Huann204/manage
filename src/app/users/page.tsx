import { redirect } from "next/navigation";
import { UsersClient } from "@/components/users/UsersClient";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { listUsers } from "@/lib/repositories/users-repo";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/users");
  }
  if (!hasPermission(user.role, "users:manage")) {
    redirect("/forbidden?from=/users");
  }

  const users = await listUsers();

  return <UsersClient users={users} currentUserId={user.id} />;
}
