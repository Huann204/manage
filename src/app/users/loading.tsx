import { ListPageSkeleton } from "@/components/ui/page-skeleton";

export default function Loading() {
  return <ListPageSkeleton statCount={4} hasFilter={false} rows={4} />;
}
