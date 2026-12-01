import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ToolbarProps {
  readonly children?: ReactNode;
  readonly actions?: ReactNode;
  readonly className?: string;
}

export function Toolbar({ children, actions, className }: ToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 shadow-card sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        {children}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

