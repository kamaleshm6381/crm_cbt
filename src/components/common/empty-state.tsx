import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  readonly title: string;
  readonly description?: string;
  readonly icon?: ReactNode | null;
  readonly action?: ReactNode;
  readonly secondaryAction?: ReactNode;
  readonly compact?: boolean;
  readonly className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  secondaryAction,
  compact = false,
  className,
}: EmptyStateProps) {
  const renderedIcon =
    icon === undefined ? <Inbox className="size-5" /> : icon;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface text-center",
        compact ? "px-4 py-8" : "px-6 py-12",
        className,
      )}
    >
      {renderedIcon ? (
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-border bg-surface-subtle text-muted-foreground">
          {renderedIcon}
        </div>
      ) : null}
      <h2 className="font-heading text-base font-semibold text-foreground">
        {title}
      </h2>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action || secondaryAction ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
