import { Flag } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import type { StatusTone } from "@/types";
import type { FollowUpPriority } from "../types/follow-up.types";

const PRIORITY_META: Record<
  FollowUpPriority,
  { readonly label: string; readonly tone: StatusTone }
> = {
  LOW: { label: "Low", tone: "neutral" },
  MEDIUM: { label: "Medium", tone: "info" },
  HIGH: { label: "High", tone: "danger" },
};

export interface FollowUpPriorityBadgeProps {
  readonly priority: FollowUpPriority;
  readonly size?: "sm" | "md";
  readonly showIcon?: boolean;
  readonly className?: string;
}

export function FollowUpPriorityBadge({
  priority,
  size = "sm",
  showIcon = true,
  className,
}: FollowUpPriorityBadgeProps) {
  const meta = PRIORITY_META[priority];
  return (
    <StatusBadge
      tone={meta.tone}
      size={size}
      icon={showIcon ? <Flag className="size-3" /> : undefined}
      className={className}
    >
      {meta.label}
    </StatusBadge>
  );
}

