import { StatusBadge } from "@/components/common/status-badge";
import type {
  LeadMeetingStatus,
  LeadStatus,
} from "@/features/leads/types/lead.types";
import {
  FOLLOW_UP_STATUS_TONE_MAP,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TONE_MAP,
  MEETING_STATUS_TONE_MAP,
} from "@/features/leads/utils/lead-helpers";
import type { StatusTone } from "@/types";
import type { EffectiveFollowUpStatus } from "../types/call-history.types";

export interface CallOutcomeBadgeProps {
  readonly outcome: LeadStatus;
  readonly showLabel?: boolean;
  readonly size?: "sm" | "md";
  readonly className?: string;
}

export function CallOutcomeBadge({
  outcome,
  showLabel = false,
  size = "sm",
  className,
}: CallOutcomeBadgeProps) {
  return (
    <StatusBadge
      tone={LEAD_STATUS_TONE_MAP[outcome]}
      size={size}
      dot
      className={className}
    >
      {showLabel ? LEAD_STATUS_LABELS[outcome] : outcome}
    </StatusBadge>
  );
}

export function CallFollowUpStatusBadge({
  status,
  size = "sm",
  className,
}: {
  readonly status: EffectiveFollowUpStatus;
  readonly size?: "sm" | "md";
  readonly className?: string;
}) {
  const tone: StatusTone =
    status === "OVERDUE" ? "danger" : FOLLOW_UP_STATUS_TONE_MAP[status];

  return (
    <StatusBadge tone={tone} size={size} dot className={className}>
      {status}
    </StatusBadge>
  );
}

export function CallMeetingStatusBadge({
  status,
  size = "sm",
  className,
}: {
  readonly status: LeadMeetingStatus;
  readonly size?: "sm" | "md";
  readonly className?: string;
}) {
  return (
    <StatusBadge
      tone={MEETING_STATUS_TONE_MAP[status]}
      size={size}
      dot
      className={className}
    >
      {status}
    </StatusBadge>
  );
}

