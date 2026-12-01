import { StatusBadge } from "@/components/common/status-badge";
import type { StatusTone } from "@/types";
import type { FollowUpComputedStatus } from "../types/follow-up.types";

const STATUS_META: Record<
  FollowUpComputedStatus,
  { readonly label: string; readonly tone: StatusTone }
> = {
  PENDING: { label: "Pending", tone: "warning" },
  COMPLETED: { label: "Completed", tone: "success" },
  OVERDUE: { label: "Overdue", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "muted" },
};

export interface FollowUpStatusBadgeProps {
  readonly status: FollowUpComputedStatus;
  readonly size?: "sm" | "md";
  readonly className?: string;
}

export function FollowUpStatusBadge({
  status,
  size = "sm",
  className,
}: FollowUpStatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <StatusBadge tone={meta.tone} size={size} dot className={className}>
      {meta.label}
    </StatusBadge>
  );
}

