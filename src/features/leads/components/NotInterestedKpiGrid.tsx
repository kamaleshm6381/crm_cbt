import {
  AlertTriangle,
  Archive,
  Clock,
  UserX,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";

export interface NotInterestedKpiGridProps {
  readonly totalNotInterested: number;
  readonly highPriorityCount: number;
  readonly recentCount: number;
  readonly olderCount?: number;
  readonly isLoading?: boolean;
}

export function NotInterestedKpiGrid({
  totalNotInterested,
  highPriorityCount,
  recentCount,
  olderCount,
  isLoading = false,
}: NotInterestedKpiGridProps) {
  const resolvedOlder =
    olderCount ?? Math.max(0, totalNotInterested - recentCount);

  return (
    <ResponsiveGrid columns={4} gap="md">
      <StatCard
        label="Total Not Interested"
        value={totalNotInterested.toLocaleString("en-US")}
        icon={<UserX className="size-5" />}
        tone="primary"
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
