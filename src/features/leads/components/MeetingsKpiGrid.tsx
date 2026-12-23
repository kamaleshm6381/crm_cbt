import {
  AlertTriangle,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";

export interface MeetingsKpiGridProps {
  readonly totalMeetings: number;
  readonly todaysMeetings: number;
  readonly dueMeetings: number;
  readonly upcomingMeetings: number;
  readonly converted: number;
  readonly notInterested: number;
  readonly isLoading?: boolean;
}

export function MeetingsKpiGrid({
  totalMeetings,
  todaysMeetings,
  dueMeetings,
  upcomingMeetings,
  converted,
  isLoading = false,
}: MeetingsKpiGridProps) {
  return (
    <ResponsiveGrid columns={4} gap="md">
      <StatCard
        label="Total Meetings"
        value={totalMeetings.toLocaleString("en-US")}
        icon={<CalendarCheck2 className="size-5" />}
        tone="primary"
        trend={{
          value: `${converted} converted`,
          direction: converted > 0 ? "up" : "neutral",
          label: "all time",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Today's Meetings"
        value={todaysMeetings.toLocaleString("en-US")}
        icon={<CalendarDays className="size-5" />}
        tone="default"
        trend={{
          value: todaysMeetings > 0 ? "Action today" : "Clear today",
          direction: todaysMeetings > 0 ? "up" : "neutral",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Due Meetings"
        value={dueMeetings.toLocaleString("en-US")}
        icon={<AlertTriangle className="size-5" />}
        tone={dueMeetings > 0 ? "danger" : "default"}
        trend={{
          value: dueMeetings > 0 ? "Needs attention" : "Zero overdue",
          direction: dueMeetings > 0 ? "down" : "neutral",
        }}
        isLoading={isLoading}
      />

      <StatCard
        label="Upcoming Meetings"
        value={upcomingMeetings.toLocaleString("en-US")}
        icon={<CalendarClock className="size-5" />}
        tone="warning"
        isLoading={isLoading}
      />
    </ResponsiveGrid>
  );
}
