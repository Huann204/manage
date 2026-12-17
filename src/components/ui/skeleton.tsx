import * as React from "react";
import { cn } from "@/lib/utils";

/** Base animated placeholder block for loading skeletons. */
export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-slate-200/75", className)}
      {...props}
    />
  );
}
