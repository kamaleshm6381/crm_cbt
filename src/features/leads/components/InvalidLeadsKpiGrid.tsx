import {
  AlertTriangle,
  Clock,
  PhoneOff,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";

export type InvalidLeadsKpiFilterKey =
  | "all"
  | "high_priority"
  | "recent";

export interface InvalidLeadsKpiGridProps {
  readonly totalInvalid: number;
  readonly highPriorityCount: number;
  readonly recentCount: number;
  readonly isLoading?: boolean;
  readonly activeKpi?: InvalidLeadsKpiFilterKey;
  readonly onKpiClick?: (key: InvalidLeadsKpiFilterKey) => void;
}

export function InvalidLeadsKpiGrid({
  totalInvalid,
  highPriorityCount,
  recentCount,
  isLoading = false,
  activeKpi = "all",
  onKpiClick,
}: InvalidLeadsKpiGridProps) {
  return (
    <section
      aria-label="Invalid leads KPI overview"
      className="grid gap-4 sm:grid-cols-3"
    >
      <StatCard
        label="Total Invalid Leads"
        value={totalInvalid.toLocaleString("en-US")}
        icon={<PhoneOff className="size-5" />}
        tone="danger"
        description="Wrong or disconnected numbers"
        isLoading={isLoading}
        isSelected={activeKpi === "all"}
        onClick={onKpiClick ? () => onKpiClick("all") : undefined}
      />

      <StatCard
        label="High Priority"
        value={highPriorityCount.toLocaleString("en-US")}
        icon={<AlertTriangle className="size-5" />}
        tone={highPriorityCount > 0 ? "warning" : "default"}
        description="High or urgent priority leads"
        isLoading={isLoading}
        isSelected={activeKpi === "high_priority"}
        onClick={onKpiClick ? () => onKpiClick("high_priority") : undefined}
      />

      <StatCard
        label="Recent (Last 7 Days)"
        value={recentCount.toLocaleString("en-US")}
        icon={<Clock className="size-5" />}
        tone="default"
        description="Marked invalid in past 7 days"
        isLoading={isLoading}
        isSelected={activeKpi === "recent"}
        onClick={onKpiClick ? () => onKpiClick("recent") : undefined}
      />
    </section>
  );
}
