import { CustomersClient } from "@/components/customers/CustomersClient";
import { listCustomers } from "@/lib/repositories/customers-repo";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await listCustomers();
  return <CustomersClient initialCustomers={customers} />;
}
