import { StatusBadge } from "@/components/common/status-badge";
import type {
  CallOutcome,
  LeadFollowUpStatus,
  LeadManagementPriority,
  LeadMeetingStatus,
  LeadStatus,
} from "../types/lead.types";
import {
  CALL_OUTCOME_TONE_MAP,
  FOLLOW_UP_STATUS_TONE_MAP,
  LEAD_STATUS_TONE_MAP,
  MEETING_STATUS_TONE_MAP,
  PRIORITY_TONE_MAP,
} from "../utils/lead-helpers";

export function LeadStatusBadge({
  status,
  size = "sm",
}: {
  readonly status: LeadStatus;
  readonly size?: "sm" | "md";
}) {
  return (
    <StatusBadge tone={LEAD_STATUS_TONE_MAP[status]} size={size} dot>
      {status}
    </StatusBadge>
  );
}

export function CallOutcomeBadge({
  outcome,
  size = "sm",
}: {
  readonly outcome: CallOutcome;
  readonly size?: "sm" | "md";
}) {
  return (
    <StatusBadge tone={CALL_OUTCOME_TONE_MAP[outcome]} size={size}>
      {outcome}
    </StatusBadge>
  );
}

export function FollowUpStatusBadge({
  status,
  size = "sm",
}: {
  readonly status: LeadFollowUpStatus;
  readonly size?: "sm" | "md";
}) {
  return (
    <StatusBadge tone={FOLLOW_UP_STATUS_TONE_MAP[status]} size={size} dot>
      {status}
    </StatusBadge>
  );
}

export function MeetingStatusBadge({
  status,
  size = "sm",
}: {
  readonly status: LeadMeetingStatus;
  readonly size?: "sm" | "md";
}) {
  return (
    <StatusBadge tone={MEETING_STATUS_TONE_MAP[status]} size={size} dot>
      {status}
    </StatusBadge>
  );
}

export function LeadPriorityBadge({
  priority,
  size = "sm",
}: {
  readonly priority: LeadManagementPriority;
  readonly size?: "sm" | "md";
}) {
  return (
    <StatusBadge tone={PRIORITY_TONE_MAP[priority]} size={size}>
      {priority}
    </StatusBadge>
  );
}
