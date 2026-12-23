import {
  BellRing,
  CalendarClock,
  CalendarDays,
  Clock,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";

export interface FutureLeadsKpiGridProps {
  readonly totalFuture: number;
  readonly availableNowCount: number;
  readonly upcomingCount: number;
  readonly unscheduledCount: number;
  readonly isLoading?: boolean;
}

export function FutureLeadsKpiGrid({
  totalFuture,
  availableNowCount,
  upcomingCount,
  unscheduledCount,
  isLoading = false,
}: FutureLeadsKpiGridProps) {
  return (
    <ResponsiveGrid columns={4} gap="md">
      <StatCard
        label="Total Future Leads"
        value={totalFuture.toLocaleString("en-US")}
        icon={<CalendarClock className="size-5" />}
        tone="primary"
        isLoading={isLoading}
      />

      <StatCard
        label="Available to Talk Now"
        value={availableNowCount.toLocaleString("en-US")}
        icon={<BellRing className="size-5" />}
        tone={availableNowCount > 0 ? "success" : "default"}
        trend={{
          value: availableNowCount > 0 ? "Ready for outreach" : "None due today",
          direction: availableNowCount > 0 ? "up" : "neutral",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Upcoming Scheduled"
        value={upcomingCount.toLocaleString("en-US")}
        icon={<CalendarDays className="size-5" />}
        tone="default"
        isLoading={isLoading}
      />

      <StatCard
        label="Optional / No Date"
        value={unscheduledCount.toLocaleString("en-US")}
        icon={<Clock className="size-5" />}
        tone="warning"
        isLoading={isLoading}
      />
    </ResponsiveGrid>
  );
}
