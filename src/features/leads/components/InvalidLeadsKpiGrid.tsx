import {
  AlertTriangle,
  Archive,
  Clock,
  PhoneOff,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";

export interface InvalidLeadsKpiGridProps {
  readonly totalInvalid: number;
  readonly highPriorityCount: number;
  readonly recentCount: number;
  readonly olderCount?: number;
  readonly isLoading?: boolean;
}

export function InvalidLeadsKpiGrid({
  totalInvalid,
  highPriorityCount,
  recentCount,
  olderCount,
  isLoading = false,
}: InvalidLeadsKpiGridProps) {
  const resolvedOlder =
    olderCount ?? Math.max(0, totalInvalid - recentCount);

  return (
    <ResponsiveGrid columns={4} gap="md">
      <StatCard
        label="Total Invalid Leads"
        value={totalInvalid.toLocaleString("en-US")}
        icon={<PhoneOff className="size-5" />}
        tone="danger"
        isLoading={isLoading}
      />

      <StatCard
        label="High Priority"
        value={highPriorityCount.toLocaleString("en-US")}
        icon={<AlertTriangle className="size-5" />}
        tone={highPriorityCount > 0 ? "warning" : "default"}
        isLoading={isLoading}
      />

      <StatCard
        label="Recent (Last 7 Days)"
        value={recentCount.toLocaleString("en-US")}
        icon={<Clock className="size-5" />}
        tone="default"
        isLoading={isLoading}
      />

      <StatCard
        label="Older Records"
        value={resolvedOlder.toLocaleString("en-US")}
        icon={<Archive className="size-5" />}
        tone="default"
        isLoading={isLoading}
      />
    </ResponsiveGrid>
  );
}
