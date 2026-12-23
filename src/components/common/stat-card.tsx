import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const statIconVariants = cva(
  "flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs",
  {
    variants: {
      tone: {
        default: "bg-[#F1EFFF] text-[#6C5DD3]",
        primary: "bg-[#6C5DD3] text-white shadow-[0_6px_16px_-4px_rgba(108,93,211,0.5)]",
        success: "bg-[#4BA3FF] text-white shadow-[0_6px_16px_-4px_rgba(75,163,255,0.45)]",
        warning: "bg-[#FF9F7F] text-white shadow-[0_6px_16px_-4px_rgba(255,159,127,0.45)]",
        danger: "bg-[#EF4444] text-white shadow-[0_6px_16px_-4px_rgba(239,68,68,0.45)]",
      },
    },
    defaultVariants: {
      tone: "primary",
    },
  },
);

const CARD_WASH_CLASSES: Record<
  NonNullable<StatCardProps["tone"]>,
  string
> = {
  default:
    "bg-[radial-gradient(circle_at_top_left,rgba(108,93,211,0.06),transparent_55%)]",
  primary:
    "bg-[radial-gradient(circle_at_top_left,rgba(108,93,211,0.09),transparent_58%)]",
  success:
    "bg-[radial-gradient(circle_at_top_left,rgba(75,163,255,0.10),transparent_58%)]",
  warning:
    "bg-[radial-gradient(circle_at_top_left,rgba(255,159,127,0.11),transparent_58%)]",
  danger:
    "bg-[radial-gradient(circle_at_top_left,rgba(239,68,68,0.09),transparent_58%)]",
};

const SPARK_BAR_COLORS: Record<
  NonNullable<StatCardProps["tone"]>,
  readonly [string, string, string, string]
> = {
  default: ["#E7E4FA", "#CFC8F7", "#A99DF0", "#6C5DD3"],
  primary: ["#E7E4FA", "#CFC8F7", "#6C5DD3", "#9D91EA"],
  success: ["#DCEEFF", "#A6D4FF", "#4BA3FF", "#87C4FF"],
  warning: ["#FFE8DF", "#FFCAB8", "#FF9F7F", "#FFB69E"],
  danger: ["#FEE2E2", "#FCA5A5", "#EF4444", "#F87171"],
};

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
  up: "text-emerald-600 dark:text-emerald-400",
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
  const isInteractive = Boolean(onClick);
  const resolvedTone = tone ?? "primary";
  const barColors = SPARK_BAR_COLORS[resolvedTone];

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
        "relative h-full rounded-2xl border bg-card shadow-card ring-0 transition-all text-left",
        CARD_WASH_CLASSES[resolvedTone],
        isInteractive &&
          "cursor-pointer hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isSelected
          ? "border-primary bg-primary/[0.04] ring-2 ring-primary shadow-sm"
          : "border-border/80 hover:shadow-elevated",
        className,
      )}
    >
      <CardContent className="flex flex-1 flex-col justify-between gap-3 px-5 py-1">
        <div className="flex items-start justify-between gap-3">
          {icon ? (
            <div className={statIconVariants({ tone })} aria-hidden="true">
              {icon}
            </div>
          ) : null}
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium leading-snug text-muted-foreground">
              {displayLabel}
            </p>
            {isLoading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-[26px]">
                {value}
              </p>
            )}
          </div>

          {!isLoading ? (
            <div
              aria-hidden="true"
              className="flex shrink-0 items-end gap-1 pb-0.5"
            >
              <span
                className="h-3 w-1.5 rounded-t-sm"
                style={{ backgroundColor: barColors[0] }}
              />
              <span
                className="h-5 w-1.5 rounded-t-sm"
                style={{ backgroundColor: barColors[1] }}
              />
              <span
                className="h-6 w-1.5 rounded-t-sm"
                style={{ backgroundColor: barColors[2] }}
              />
              <span
                className="h-4 w-1.5 rounded-t-sm"
                style={{ backgroundColor: barColors[3] }}
              />
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <Skeleton className="h-4 w-36" />
        ) : trend && TrendIcon ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-1 font-semibold tabular-nums",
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
          </div>
        ) : null}

        {footer ? (
          <div className="border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
            {footer}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
