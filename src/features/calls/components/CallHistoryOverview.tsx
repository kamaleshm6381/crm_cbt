import {
  CheckCircle2,
  Phone,
  PhoneCall,
  PhoneOutgoing,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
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
    <ResponsiveGrid columns={4} gap="md">
      <StatCard
        label="Total Calls"
        value={stats.totalCalls}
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
        icon={<PhoneCall className="size-5" />}
        tone="success"
        trend={{
          value: `${stats.connectionRatePct}%`,
          direction: stats.connectionRatePct >= 75 ? "up" : "neutral",
          label: `${stats.notAnsweredCalls} unanswered`,
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Converted Leads"
        value={stats.convertedLeadsCount}
        icon={<CheckCircle2 className="size-5" />}
        tone="success"
        trend={{
          value: `${stats.conversionRatePct}%`,
          direction: stats.convertedLeadsCount > 0 ? "up" : "neutral",
          label: `${stats.followUpsGenerated} follow-ups routed`,
        }}
        isLoading={isLoading}
      />
    </ResponsiveGrid>
  );
}
