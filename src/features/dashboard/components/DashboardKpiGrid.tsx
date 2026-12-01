import type { ReactNode } from "react";
import { CheckCircle2, Clock, PhoneCall, Users } from "lucide-react";
import { StatCard, type StatCardProps } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import type { DashboardKpiId, DashboardKpiMetric } from "../types/dashboard.types";

const KPI_ICON_MAP: Record<DashboardKpiId, ReactNode> = {
  totalLeads: <Users className="size-5" />,
  callsToday: <PhoneCall className="size-5" />,
  pendingFollowUps: <Clock className="size-5" />,
  convertedLeads: <CheckCircle2 className="size-5" />,
};

const KPI_TONE_MAP: Record<DashboardKpiId, NonNullable<StatCardProps["tone"]>> = {
  totalLeads: "primary",
  callsToday: "default",
  pendingFollowUps: "warning",
  convertedLeads: "success",
};

export interface DashboardKpiGridProps {
  readonly kpis: readonly DashboardKpiMetric[];
  readonly isLoading?: boolean;
}

export function DashboardKpiGrid({
  kpis,
  isLoading = false,
}: DashboardKpiGridProps) {
  return (
    <ResponsiveGrid columns={4} gap="md">
      {kpis.map((kpi) => (
        <StatCard
          key={kpi.id}
          label={kpi.title}
          value={kpi.value.toLocaleString("en-US")}
          icon={KPI_ICON_MAP[kpi.id]}
          tone={KPI_TONE_MAP[kpi.id]}
          trend={{
            value: kpi.trendValue,
            direction: kpi.trendDirection,
            label: kpi.comparisonLabel,
          }}
          description={kpi.description}
          isLoading={isLoading}
        />
      ))}
    </ResponsiveGrid>
  );
}

