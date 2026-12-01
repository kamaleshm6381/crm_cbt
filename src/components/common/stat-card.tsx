import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const statIconVariants = cva(
  "flex size-10 shrink-0 items-center justify-center rounded-lg border",
  {
    variants: {
      tone: {
        default: "border-border bg-surface-subtle text-foreground",
        primary: "border-primary/20 bg-primary/10 text-primary",
        success: "border-success/20 bg-success/10 text-success",
        warning: "border-warning/25 bg-warning/15 text-amber-700 dark:text-warning",
        danger: "border-danger/20 bg-danger/10 text-danger",
      },
    },
    defaultVariants: {
      tone: "primary",
    },
  },
);

export type StatTrendDirection = "up" | "down" | "neutral";

export interface StatTrend {
  readonly value: string;
  readonly direction: StatTrendDirection;
  readonly label?: string;
}

export interface StatCardProps extends VariantProps<typeof statIconVariants> {
  readonly label?: string;
  readonly title?: string;
  readonly value: string | number;
  readonly description?: string;
  readonly subtitle?: string;
  readonly icon?: ReactNode;
  readonly trend?: StatTrend;
  readonly footer?: ReactNode;
  readonly isLoading?: boolean;
  readonly className?: string;
  readonly onClick?: () => void;
  readonly isSelected?: boolean;
}

const trendClasses: Record<StatTrendDirection, string> = {
  up: "text-success",
  down: "text-danger",
  neutral: "text-muted-foreground",
};

const trendIcons: Record<StatTrendDirection, typeof TrendingUp> = {
  up: TrendingUp,
  down: TrendingDown,
  neutral: Minus,
};

export function StatCard({
  label,
  title,
  value,
  description,
  subtitle,
  icon,
  trend,
  tone = "primary",
  footer,
  isLoading = false,
  className,
  onClick,
  isSelected = false,
}: StatCardProps) {
  const TrendIcon = trend ? trendIcons[trend.direction] : null;
  const displayLabel = label ?? title ?? "";
  const displayDescription = description ?? subtitle;
  const isInteractive = Boolean(onClick);

  return (
    <Card
      role={isInteractive ? "button" : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        isInteractive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={cn(
        "border bg-card shadow-card ring-0 transition-all text-left",
        isInteractive &&
          "cursor-pointer hover:border-primary/40 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isSelected
          ? "border-primary bg-primary/[0.04] ring-2 ring-primary shadow-sm"
          : "border-border hover:shadow-elevated",
        className,
      )}
    >
      <CardContent className="flex flex-col gap-3 px-5 py-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium leading-snug tracking-wide text-muted-foreground uppercase">
              {displayLabel}
            </p>
            {isLoading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <p className="font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                {value}
              </p>
            )}
          </div>
          {icon ? (
            <div className={statIconVariants({ tone })} aria-hidden="true">
              {icon}
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <Skeleton className="h-4 w-36" />
        ) : trend || displayDescription ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {trend && TrendIcon ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-medium tabular-nums",
                  trendClasses[trend.direction],
                )}
              >
                <TrendIcon className="size-3.5" aria-hidden="true" />
                <span>{trend.value}</span>
                {trend.label ? (
                  <span className="font-normal text-muted-foreground">
                    {trend.label}
                  </span>
                ) : null}
              </span>
            ) : null}
            {displayDescription ? (
              <span className="text-muted-foreground">
                {displayDescription}
              </span>
            ) : null}
          </div>
        ) : null}

        {footer ? (
          <div className="border-t border-border pt-2.5 text-xs text-muted-foreground">
            {footer}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

