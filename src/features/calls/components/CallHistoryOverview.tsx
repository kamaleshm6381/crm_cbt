"use client";

import {
  CalendarClock,
  CheckCircle2,
  Phone,
  PhoneCall,
  PhoneMissed,
  PhoneOutgoing,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import type { CallHistoryOverviewStats } from "../types/call-history.types";

export interface CallHistoryOverviewProps {
  readonly stats: CallHistoryOverviewStats;
  readonly isLoading?: boolean;
}

export function CallHistoryOverview({
  stats,
  isLoading = false,
}: CallHistoryOverviewProps) {
  return (
    <section
      aria-label="Call history KPI overview"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
    >
      <StatCard
        label="Total Calls"
        value={stats.totalCalls}
        description="Logged organization call records"
        icon={<Phone className="size-5" />}
        tone="primary"
        trend={{
          value: `${stats.averageDurationMinutes}m avg`,
          direction: stats.totalCalls > 0 ? "up" : "neutral",
          label: "duration",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Today's Calls"
        value={stats.todayCalls}
        description="Calls logged on current day"
        icon={<PhoneOutgoing className="size-5" />}
        tone="default"
        trend={{
          value: stats.todayCalls > 0 ? "Active today" : "None today yet",
          direction: stats.todayCalls > 0 ? "up" : "neutral",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Connected Calls"
        value={stats.connectedCalls}
        description="Reached customer & logged outcome"
        icon={<PhoneCall className="size-5" />}
        tone="success"
        trend={{
          value: `${stats.connectionRatePct}%`,
          direction: stats.connectionRatePct >= 75 ? "up" : "neutral",
          label: "connect rate",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Not Answered"
        value={stats.notAnsweredCalls}
        description="Wrong / unreachable numbers"
        icon={<PhoneMissed className="size-5" />}
        tone={stats.notAnsweredCalls > 0 ? "danger" : "default"}
        trend={{
          value: `${
            stats.totalCalls > 0
              ? Math.round(
                  (stats.notAnsweredCalls / stats.totalCalls) * 1000,
                ) / 10
              : 0
          }%`,
          direction: stats.notAnsweredCalls > 0 ? "down" : "neutral",
          label: "of total",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Follow-ups Routed"
        value={stats.followUpsGenerated}
        description="Callbacks moved to Follow-up Management"
        icon={<CalendarClock className="size-5" />}
        tone="warning"
        trend={{
          value: `${stats.pendingFollowUpsCount} in Follow-ups`,
          direction: stats.overdueFollowUpsCount > 0 ? "down" : "neutral",
          label: "active queue",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Converted Leads"
        value={stats.convertedLeadsCount}
        description="Unique leads won via calls"
        icon={<CheckCircle2 className="size-5" />}
        tone="success"
        trend={{
          value: `${stats.conversionRatePct}%`,
          direction: stats.convertedLeadsCount > 0 ? "up" : "neutral",
          label: "call win rate",
        }}
        isLoading={isLoading}
      />
    </section>
  );
}

