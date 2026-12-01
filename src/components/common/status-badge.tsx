import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/types";

export const statusBadgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      tone: {
        default: "border-primary/20 bg-primary/10 text-primary",
        success: "border-success/25 bg-success/10 text-success",
        warning:
          "border-warning/30 bg-warning/15 text-amber-700 dark:text-warning",
        danger: "border-danger/25 bg-danger/10 text-danger",
        neutral: "border-border bg-secondary text-secondary-foreground",
        info: "border-info/25 bg-info/10 text-info",
        destructive:
          "border-destructive/25 bg-destructive/10 text-destructive",
        muted: "border-border bg-muted text-muted-foreground",
      } satisfies Record<StatusTone, string>,
      size: {
        sm: "px-2 py-0.5 text-[11px] leading-4",
        md: "px-2.5 py-0.5 text-xs leading-5",
      },
    },
    defaultVariants: {
      tone: "default",
      size: "md",
    },
  },
);

export interface StatusBadgeProps
  extends VariantProps<typeof statusBadgeVariants> {
  readonly children: ReactNode;
  readonly dot?: boolean;
  readonly icon?: ReactNode;
  readonly className?: string;
}

export function StatusBadge({
  children,
  tone = "default",
  size = "md",
  dot = false,
  icon,
  className,
}: StatusBadgeProps) {
  return (
    <span className={cn(statusBadgeVariants({ tone, size }), className)}>
      {dot ? (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      ) : null}
      {icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 items-center">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
