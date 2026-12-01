import {
  AlertTriangle,
  Ban,
  Clock,
  Sparkles,
  UserX,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";

export type NotInterestedKpiFilterKey =
  | "all"
  | "not_interested_only"
  | "in_future"
  | "high_priority"
  | "recent";

export interface NotInterestedKpiGridProps {
  readonly totalNotInterested: number;
  readonly notInterestedOnlyCount: number;
  readonly inFutureCount: number;
  readonly highPriorityCount: number;
  readonly recentCount: number;
  readonly isLoading?: boolean;
  readonly activeKpi?: NotInterestedKpiFilterKey;
  readonly onKpiClick?: (key: NotInterestedKpiFilterKey) => void;
}

export function NotInterestedKpiGrid({
  totalNotInterested,
  notInterestedOnlyCount,
  inFutureCount,
  highPriorityCount,
  recentCount,
  isLoading = false,
  activeKpi = "all",
  onKpiClick,
}: NotInterestedKpiGridProps) {
  return (
    <section
      aria-label="Not interested leads KPI overview"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      <StatCard
        label="Total Not Interested"
        value={totalNotInterested.toLocaleString("en-US")}
        icon={<UserX className="size-5" />}
        tone="primary"
        description="Not interested & in-future leads"
        isLoading={isLoading}
        isSelected={activeKpi === "all"}
        onClick={onKpiClick ? () => onKpiClick("all") : undefined}
      />

      <StatCard
        label="Not Interested"
        value={notInterestedOnlyCount.toLocaleString("en-US")}
        icon={<Ban className="size-5" />}
        tone="danger"
        description="Declined or disqualified leads"
        isLoading={isLoading}
        isSelected={activeKpi === "not_interested_only"}
        onClick={
          onKpiClick ? () => onKpiClick("not_interested_only") : undefined
        }
      />

      <StatCard
        label="In Future"
        value={inFutureCount.toLocaleString("en-US")}
        icon={<Sparkles className="size-5" />}
        tone="default"
        description="Interested in future outreach"
        isLoading={isLoading}
        isSelected={activeKpi === "in_future"}
        onClick={onKpiClick ? () => onKpiClick("in_future") : undefined}
      />

      <StatCard
        label="High Priority"
        value={highPriorityCount.toLocaleString("en-US")}
        icon={<AlertTriangle className="size-5" />}
        tone={highPriorityCount > 0 ? "warning" : "default"}
        description="High or urgent priority prospects"
        isLoading={isLoading}
        isSelected={activeKpi === "high_priority"}
        onClick={onKpiClick ? () => onKpiClick("high_priority") : undefined}
      />

      <StatCard
        label="Recent (Last 7 Days)"
        value={recentCount.toLocaleString("en-US")}
        icon={<Clock className="size-5" />}
        tone="default"
        description="Updated in the past 7 days"
        isLoading={isLoading}
        isSelected={activeKpi === "recent"}
        onClick={onKpiClick ? () => onKpiClick("recent") : undefined}
      />
    </section>
  );
}
