import { notFound } from "next/navigation";
import { CustomerDetailClient } from "@/components/customers/CustomerDetailClient";
import { getCustomerById } from "@/lib/repositories/customers-repo";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customer = await getCustomerById(id);

  if (!customer) {
    notFound();
  }

  return <CustomerDetailClient customer={customer} />;
}
