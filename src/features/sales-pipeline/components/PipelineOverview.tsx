"use client";

import {
  BriefcaseBusiness,
  CalendarCheck2,
  CheckCircle2,
  IndianRupee,
  Layers,
  XCircle,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import type { PipelineOverviewStats } from "../types/pipeline.types";
import { formatInrCurrency } from "../utils/pipeline.utils";

export interface PipelineOverviewProps {
  readonly stats: PipelineOverviewStats;
  readonly isLoading?: boolean;
}

export function PipelineOverview({
  stats,
  isLoading = false,
}: PipelineOverviewProps) {
  const conversionRate =
    stats.totalPipelineLeads > 0
      ? Math.round((stats.convertedLeads / stats.totalPipelineLeads) * 100)
      : 0;

  return (
    <section aria-label="Sales pipeline KPI overview">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Total Pipeline Leads"
          value={stats.totalPipelineLeads}
          description="Connected to Lead Management"
          icon={<Layers className="size-4" />}
          tone="primary"
          isLoading={isLoading}
        />

        <StatCard
          title="Active Opportunities"
          value={stats.activeOpportunities}
          description="Open deals across active stages"
          icon={<BriefcaseBusiness className="size-4" />}
          tone="default"
          isLoading={isLoading}
        />

        <StatCard
          title="Meetings Scheduled"
          value={stats.meetingsScheduled}
          description={`${stats.upcomingMeetingsCount} lead${stats.upcomingMeetingsCount === 1 ? "" : "s"} with active meetings`}
          icon={<CalendarCheck2 className="size-4" />}
          tone="primary"
          isLoading={isLoading}
        />

        <StatCard
          title="Converted Leads"
          value={stats.convertedLeads}
          description={`${conversionRate}% overall pipeline win share`}
          icon={<CheckCircle2 className="size-4" />}
          tone="success"
          trend={
            stats.convertedLeads > 0
              ? {
                  value: `${conversionRate}%`,
                  direction: "up",
                  label: "won",
                }
              : undefined
          }
          isLoading={isLoading}
        />

        <StatCard
          title="Lost Opportunities"
          value={stats.lostOpportunities}
          description="Closed-lost / disqualified deals"
          icon={<XCircle className="size-4" />}
          tone="danger"
          isLoading={isLoading}
        />

        <StatCard
          title="Potential Revenue"
          value={formatInrCurrency(stats.potentialRevenueInr)}
          description={`Weighted forecast: ${formatInrCurrency(stats.weightedPotentialRevenueInr)}`}
          icon={<IndianRupee className="size-4" />}
          tone="warning"
          isLoading={isLoading}
        />
      </div>
    </section>
  );
}

