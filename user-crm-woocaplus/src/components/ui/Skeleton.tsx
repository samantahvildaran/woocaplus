"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type SkeletonProps = {
  className?: string;
  style?: CSSProperties;
};

/** Base skeleton block — theme tokens */
export function Skeleton({ className, style }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-bg-header-alt",
        className,
      )}
      style={style}
      aria-hidden
    />
  );
}

export function SkeletonCard({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border-base bg-bg-panel-alt p-4",
        className,
      )}
    >
      <Skeleton className="mb-3 h-4 w-1/3" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="mt-3 h-3 w-1/2" />
    </div>
  );
}

export function SkeletonKpiRow({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

const COL_WIDTHS = [
  "minmax(140px,1.6fr)",
  "minmax(90px,1fr)",
  "minmax(90px,1fr)",
  "minmax(110px,1.2fr)",
  "minmax(70px,0.8fr)",
  "minmax(80px,0.9fr)",
  "minmax(90px,1fr)",
  "minmax(70px,0.7fr)",
  "minmax(90px,1fr)",
  "minmax(64px,0.6fr)",
];

function colTemplate(cols: number, withAvatar: boolean) {
  const parts: string[] = [];
  if (withAvatar) parts.push("44px");
  for (let i = 0; i < cols; i++) {
    parts.push(COL_WIDTHS[i % COL_WIDTHS.length]);
  }
  parts.push("72px"); // actions
  return parts.join(" ");
}

/** Table-shaped skeleton that mirrors real CRM tables */
export function SkeletonTable({
  rows = 6,
  cols = 5,
  withAvatar = false,
  withToolbar = false,
  dense = false,
  className,
}: {
  rows?: number;
  cols?: number;
  /** First cell = avatar + name (customers / members) */
  withAvatar?: boolean;
  /** Fake search/filter bar above table */
  withToolbar?: boolean;
  /** Compact rows for overlays */
  dense?: boolean;
  className?: string;
}) {
  const grid = colTemplate(cols, withAvatar);
  const rowPad = dense ? "px-3 py-2.5" : "px-4 py-3.5";

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border-base bg-bg-panel-alt shadow-sm",
        className,
      )}
      aria-hidden
    >
      {withToolbar && (
        <div className="flex flex-wrap items-center gap-3 border-b border-border-base bg-bg-panel px-4 py-3">
          <Skeleton className="h-10 min-w-[180px] flex-1 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-24 rounded-xl" />
        </div>
      )}

      {/* header */}
      <div
        className={cn(
          "grid items-center gap-3 border-b border-border-base bg-bg-header-alt",
          rowPad,
        )}
        style={{ gridTemplateColumns: grid }}
      >
        {withAvatar && <span />}
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton
            key={`h-${i}`}
            className="h-3 rounded"
            style={{ width: `${55 + ((i * 17) % 35)}%` } as CSSProperties}
          />
        ))}
        <Skeleton className="h-3 w-10 justify-self-end rounded" />
      </div>

      {/* body rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className={cn(
            "grid items-center gap-3 border-b border-border-row last:border-b-0",
            rowPad,
            r % 2 === 1 && "bg-bg-panel/40",
          )}
          style={{ gridTemplateColumns: grid }}
        >
          {withAvatar && (
            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          )}
          {Array.from({ length: cols }).map((_, c) => {
            const isPrimary = withAvatar ? c === 0 : c === 0;
            return (
              <Skeleton
                key={c}
                className={cn(
                  "h-3.5 rounded",
                  isPrimary && c === 0 && withAvatar && "h-4",
                )}
                style={
                  {
                    width: `${45 + ((r * 11 + c * 19) % 45)}%`,
                    maxWidth: "100%",
                  } as CSSProperties
                }
              />
            );
          })}
          <div className="flex justify-end gap-1.5">
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonWidget({
  className = "min-h-[300px] sm:min-h-[350px]",
}: SkeletonProps) {
  return (
    <Skeleton className={cn("w-full rounded-xl border border-border-base", className)} />
  );
}

export function SkeletonList({
  rows = 6,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl border border-border-base bg-bg-panel-alt p-3"
        >
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-8 w-16 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonForm({
  fields = 4,
  className,
}: {
  fields?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "space-y-4 rounded-xl border border-border-base bg-bg-panel-alt p-5",
        className,
      )}
    >
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      ))}
      <Skeleton className="mt-2 h-11 w-36 rounded-xl" />
    </div>
  );
}

/** Full page / section loading shell */
export function SkeletonPage({
  showHeader = true,
  showKpis = true,
  showTable = true,
  className,
}: {
  showHeader?: boolean;
  showKpis?: boolean;
  showTable?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("space-y-4 p-4 sm:p-6", className)}>
      {showHeader && (
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      )}
      {showKpis && <SkeletonKpiRow count={4} />}
      {showTable && (
        <SkeletonTable rows={8} cols={5} withToolbar withAvatar />
      )}
    </div>
  );
}

export function SkeletonHeaderChrome({ className }: SkeletonProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Skeleton className="h-8 w-32 rounded-lg" />
      <Skeleton className="h-9 w-9 rounded-full" />
      <Skeleton className="h-9 w-9 rounded-full" />
    </div>
  );
}

export default Skeleton;
