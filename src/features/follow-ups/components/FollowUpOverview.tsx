"use client";

import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  ListChecks,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import type { FollowUpOverviewStats } from "../types/follow-up.types";

export interface FollowUpOverviewProps {
  readonly stats: FollowUpOverviewStats;
  readonly isLoading?: boolean;
}

export function FollowUpOverview({
  stats,
  isLoading = false,
}: FollowUpOverviewProps) {
  return (
    <ResponsiveGrid columns={4} gap="md">
      <StatCard
        label="Total Follow-ups"
        value={stats.totalFollowUps}
        icon={<ListChecks className="size-5" />}
        tone="primary"
        trend={{
          value: `${stats.pendingFollowUps} pending`,
          direction: "neutral",
          label: `${stats.overdueFollowUps} overdue`,
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Today's Follow-ups"
        value={stats.todaysFollowUps}
        icon={<CalendarDays className="size-5" />}
        tone="default"
        trend={{
          value: stats.todaysFollowUps > 0 ? "Action today" : "Clear today",
          direction: stats.todaysFollowUps > 0 ? "up" : "neutral",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Upcoming Follow-ups"
        value={stats.upcomingFollowUps}
        icon={<CalendarClock className="size-5" />}
        tone="primary"
        trend={{
          value: `${stats.pendingFollowUps} on-schedule`,
          direction: "neutral",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Overdue Follow-ups"
        value={stats.overdueFollowUps}
        icon={<AlertTriangle className="size-5" />}
        tone={stats.overdueFollowUps > 0 ? "danger" : "default"}
        trend={{
          value:
            stats.overdueFollowUps > 0 ? "Needs attention" : "Zero overdue",
          direction: stats.overdueFollowUps > 0 ? "down" : "neutral",
        }}
        isLoading={isLoading}
      />
    </ResponsiveGrid>
  );
}
