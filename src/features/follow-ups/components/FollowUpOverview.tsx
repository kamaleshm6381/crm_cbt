"use client";

import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  Clock,
  ListChecks,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import type { FollowUpOverviewStats } from "../types/follow-up.types";

export type FollowUpOverviewFilterKey =
  | "all"
  | "today"
  | "upcoming"
  | "overdue"
  | "pending";

export interface FollowUpOverviewProps {
  readonly stats: FollowUpOverviewStats;
  readonly isLoading?: boolean;
  readonly activeKpi?: FollowUpOverviewFilterKey;
  readonly onKpiClick?: (key: FollowUpOverviewFilterKey) => void;
}

export function FollowUpOverview({
  stats,
  isLoading = false,
  activeKpi = "all",
  onKpiClick,
}: FollowUpOverviewProps) {
  return (
    <section
      aria-label="Follow-up KPI overview"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <StatCard
        label="Total Follow-ups"
        value={stats.totalFollowUps}
        description="Pending & overdue current follow-ups"
        icon={<ListChecks className="size-5" />}
        tone="primary"
        trend={{
          value: `${stats.pendingFollowUps} pending · ${stats.overdueFollowUps} overdue`,
          direction: stats.overdueFollowUps > 0 ? "down" : "neutral",
        }}
        isLoading={isLoading}
        isSelected={activeKpi === "all"}
        onClick={onKpiClick ? () => onKpiClick("all") : undefined}
      />

      <StatCard
        label="Today's Follow-ups"
        value={stats.todaysFollowUps}
        description="Due on current CRM date"
        icon={<CalendarDays className="size-5" />}
        tone="default"
        trend={{
          value: stats.todaysFollowUps > 0 ? "Action today" : "Clear today",
          direction: stats.todaysFollowUps > 0 ? "up" : "neutral",
        }}
        isLoading={isLoading}
        isSelected={activeKpi === "today"}
        onClick={onKpiClick ? () => onKpiClick("today") : undefined}
      />

      <StatCard
        label="Upcoming Follow-ups"
        value={stats.upcomingFollowUps}
        description="Pending future callbacks"
        icon={<CalendarClock className="size-5" />}
        tone="primary"
        isLoading={isLoading}
        isSelected={activeKpi === "upcoming"}
        onClick={onKpiClick ? () => onKpiClick("upcoming") : undefined}
      />

      <StatCard
        label="Overdue Follow-ups"
        value={stats.overdueFollowUps}
        description="Pending past scheduled slot"
        icon={<AlertTriangle className="size-5" />}
        tone={stats.overdueFollowUps > 0 ? "danger" : "default"}
        trend={{
          value:
            stats.overdueFollowUps > 0 ? "Needs attention" : "Zero overdue",
          direction: stats.overdueFollowUps > 0 ? "down" : "neutral",
        }}
        isLoading={isLoading}
        isSelected={activeKpi === "overdue"}
        onClick={onKpiClick ? () => onKpiClick("overdue") : undefined}
      />

      <StatCard
        label="Pending Follow-ups"
        value={stats.pendingFollowUps}
        description="On-schedule active callbacks"
        icon={<Clock className="size-5" />}
        tone="warning"
        isLoading={isLoading}
        isSelected={activeKpi === "pending"}
        onClick={onKpiClick ? () => onKpiClick("pending") : undefined}
      />
    </section>
  );
}

