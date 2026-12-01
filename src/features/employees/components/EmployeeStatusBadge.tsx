import { StatusBadge } from "@/components/common/status-badge";
import type { StatusTone } from "@/types";
import type {
  EmployeeAccountStatus,
  EmployeeActivityKind,
} from "../types/employee.types";

const STATUS_META: Record<
  EmployeeAccountStatus,
  { readonly label: string; readonly tone: StatusTone }
> = {
  ACTIVE: { label: "Active", tone: "success" },
  INACTIVE: { label: "Inactive", tone: "muted" },
};

const ACTIVITY_KIND_META: Record<
  EmployeeActivityKind,
  { readonly label: string; readonly tone: StatusTone }
> = {
  call: { label: "Call", tone: "info" },
  follow_up: { label: "Follow-up", tone: "warning" },
  meeting: { label: "Meeting", tone: "success" },
  assignment: { label: "Assignment", tone: "default" },
  status_change: { label: "Status", tone: "neutral" },
};

export interface EmployeeStatusBadgeProps {
  readonly status: EmployeeAccountStatus;
  readonly size?: "sm" | "md";
  readonly className?: string;
}

export function EmployeeStatusBadge({
  status,
  size = "md",
  className,
}: EmployeeStatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <StatusBadge tone={meta.tone} size={size} dot className={className}>
      {meta.label}
    </StatusBadge>
  );
}

export function EmployeeActivityKindBadge({
  kind,
  size = "sm",
  className,
}: {
  readonly kind: EmployeeActivityKind;
  readonly size?: "sm" | "md";
  readonly className?: string;
}) {
  const meta = ACTIVITY_KIND_META[kind];
  return (
    <StatusBadge tone={meta.tone} size={size} className={className}>
      {meta.label}
    </StatusBadge>
  );
}

