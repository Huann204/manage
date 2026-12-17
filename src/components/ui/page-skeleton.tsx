import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function StatCardsGrid({ count }: { count: 3 | 4 }) {
  const gridCols =
    count === 3 ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-2 lg:grid-cols-4";

  return (
    <div className={`grid gap-3 sm:gap-4 ${gridCols}`}>
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx}>
          <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-7 w-20 sm:h-8 sm:w-28" />
              <Skeleton className="h-3 w-32 max-w-full" />
            </div>
            <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Loading skeleton matching the dashboard KPI cards, workflow strip, and overview panels. */
export function DashboardSkeleton() {
  return (
    <div
      className="mx-auto max-w-7xl space-y-4 sm:space-y-6"
      aria-busy="true"
      aria-label="Đang tải dữ liệu..."
    >
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="space-y-2">
            <Skeleton className="h-6 w-64 sm:h-7 sm:w-80" />
            <Skeleton className="h-4 w-full max-w-xl" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-36 rounded-lg" />
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
        </CardContent>
      </Card>

      <StatCardsGrid count={4} />

      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-3.5 w-72 max-w-full" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-lg border bg-slate-50/60 p-3"
              >
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-28 max-w-full" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 sm:gap-6">
        {Array.from({ length: 2 }).map((_, cardIdx) => (
          <Card key={cardIdx}>
            <CardHeader className="pb-3">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3.5 w-64 max-w-full" />
            </CardHeader>
            <CardContent className="space-y-3">
              {Array.from({ length: 5 }).map((__, rowIdx) => (
                <div
                  key={rowIdx}
                  className="flex items-center justify-between gap-3 border-b pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

interface ListPageSkeletonProps {
  statCount?: 3 | 4;
  hasTabs?: boolean;
  hasFilter?: boolean;
  rows?: number;
}

/** Loading skeleton for list, filter, and table/card pages. */
export function ListPageSkeleton({
  statCount = 4,
  hasTabs = false,
  hasFilter = true,
  rows = 6,
}: ListPageSkeletonProps) {
  return (
    <div
      className="mx-auto max-w-7xl space-y-4 sm:space-y-6"
      aria-busy="true"
      aria-label="Đang tải dữ liệu..."
    >
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="space-y-2">
            <Skeleton className="h-6 w-56 sm:h-7 sm:w-72" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-9 w-36 shrink-0 rounded-lg" />
        </CardContent>
      </Card>

      <StatCardsGrid count={statCount} />

      {hasTabs ? (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-32 rounded-lg" />
          ))}
        </div>
      ) : null}

      {hasFilter ? (
        <Card>
          <CardContent className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
            <Skeleton className="h-9 flex-1 rounded-lg" />
            <div className="flex gap-2">
              <Skeleton className="h-9 w-32 rounded-lg" />
              <Skeleton className="h-9 w-28 rounded-lg" />
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="hidden md:block">
        <CardContent className="p-0">
          <div className="grid grid-cols-5 gap-4 border-b bg-slate-50/70 px-5 py-3.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-4 w-24" />
            ))}
          </div>
          <div className="divide-y">
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <div
                key={rowIdx}
                className="grid grid-cols-5 items-center gap-4 px-5 py-4"
              >
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="ml-auto h-8 w-20 rounded-md" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3 md:hidden">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Card key={idx}>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3.5 w-44" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-8 w-24 rounded-md" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

interface DetailPageSkeletonProps {
  hasStepper?: boolean;
}

/** Loading skeleton for reception and customer detail workspaces. */
export function DetailPageSkeleton({
  hasStepper = false,
}: DetailPageSkeletonProps) {
  return (
    <div
      className="mx-auto max-w-7xl space-y-4 sm:space-y-6"
      aria-busy="true"
      aria-label="Đang tải dữ liệu..."
    >
      <Skeleton className="h-5 w-36" />

      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-6 w-64 sm:w-80" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
        </CardContent>
      </Card>

      {hasStepper ? (
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton className="h-2 w-full rounded-full" />
                  <Skeleton className="h-3.5 w-20 max-w-full" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-9 w-28 rounded-lg" />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3 sm:gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 border-b pb-3 last:border-b-0 last:pb-0"
              >
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-48 max-w-full" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
