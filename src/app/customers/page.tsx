import { redirect } from "next/navigation";
import { CustomersClient } from "@/components/customers/CustomersClient";
import { hasPermission } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { listCustomers } from "@/lib/repositories/customers-repo";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/customers");

  const customers = await listCustomers();
  return (
    <CustomersClient
      initialCustomers={customers}
      canManage={hasPermission(user.role, "customers:manage")}
    />
  );
}
