import { Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type LoadingStateVariant = "card" | "table" | "list" | "inline";

export interface LoadingStateProps {
  readonly variant?: LoadingStateVariant;
  readonly count?: number;
  readonly columns?: number;
  readonly label?: string;
  readonly className?: string;
}

export function LoadingState({
  variant = "card",
  count = 4,
  columns = 5,
  label = "Loading data...",
  className,
}: LoadingStateProps) {
  if (variant === "inline") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground",
          className,
        )}
      >
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        <span>{label}</span>
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "overflow-hidden rounded-xl border border-border bg-card shadow-xs",
          className,
        )}
      >
        <span className="sr-only">{label}</span>
        <div className="border-b border-border bg-surface-subtle px-4 py-3">
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((_, index) => (
              <Skeleton key={`header-${index}`} className="h-4 w-3/4" />
            ))}
          </div>
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: count }).map((_, rowIndex) => (
            <div
              key={`row-${rowIndex}`}
              className="grid gap-4 px-4 py-3.5"
              style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: columns }).map((__, cellIndex) => (
                <Skeleton
                  key={`cell-${rowIndex}-${cellIndex}`}
                  className={cn(
                    "h-4",
                    cellIndex === 0 ? "w-full" : "w-4/5",
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn("flex flex-col gap-3", className)}
      >
        <span className="sr-only">{label}</span>
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={`list-item-${index}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
          >
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
        className,
      )}
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, index) => (
        <Card
          key={`card-${index}`}
          className="border border-border bg-card shadow-xs ring-0"
        >
          <CardContent className="space-y-3 px-5 py-1">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-7 w-28" />
              </div>
              <Skeleton className="size-10 rounded-lg" />
            </div>
            <Skeleton className="h-3.5 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

