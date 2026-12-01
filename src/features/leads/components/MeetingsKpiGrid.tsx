import {
  AlertTriangle,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  UserX,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";

export type MeetingKpiFilterKey =
  | "all"
  | "today"
  | "due"
  | "upcoming"
  | "converted"
  | "not_interested";

export interface MeetingsKpiGridProps {
  readonly totalMeetings: number;
  readonly todaysMeetings: number;
  readonly dueMeetings: number;
  readonly upcomingMeetings: number;
  readonly converted: number;
  readonly notInterested: number;
  readonly isLoading?: boolean;
  readonly activeKpi?: MeetingKpiFilterKey;
  readonly onKpiClick?: (key: MeetingKpiFilterKey) => void;
}

export function MeetingsKpiGrid({
  totalMeetings,
  todaysMeetings,
  dueMeetings,
  upcomingMeetings,
  converted,
  notInterested,
  isLoading = false,
  activeKpi = "all",
  onKpiClick,
}: MeetingsKpiGridProps) {
  return (
    <section
      aria-label="Meeting scheduled KPI overview"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <StatCard
        label="Total Meetings"
        value={totalMeetings.toLocaleString("en-US")}
        icon={<CalendarCheck2 className="size-5" />}
        tone="primary"
        description="Active scheduled & rescheduled meetings"
        isLoading={isLoading}
        isSelected={activeKpi === "all"}
        onClick={onKpiClick ? () => onKpiClick("all") : undefined}
      />

      <StatCard
        label="Today's Meetings"
        value={todaysMeetings.toLocaleString("en-US")}
        icon={<CalendarDays className="size-5" />}
        tone="default"
        description="Scheduled for today"
        trend={{
          value: todaysMeetings > 0 ? "Action today" : "Clear today",
          direction: todaysMeetings > 0 ? "up" : "neutral",
        }}
        isLoading={isLoading}
        isSelected={activeKpi === "today"}
        onClick={onKpiClick ? () => onKpiClick("today") : undefined}
      />

      <StatCard
        label="Due Meetings"
        value={dueMeetings.toLocaleString("en-US")}
        icon={<AlertTriangle className="size-5" />}
        tone={dueMeetings > 0 ? "danger" : "default"}
        description="Due today or past scheduled slot"
        trend={{
          value: dueMeetings > 0 ? "Needs attention" : "Zero overdue",
          direction: dueMeetings > 0 ? "down" : "neutral",
        }}
        isLoading={isLoading}
        isSelected={activeKpi === "due"}
        onClick={onKpiClick ? () => onKpiClick("due") : undefined}
      />

      <StatCard
        label="Upcoming Meetings"
        value={upcomingMeetings.toLocaleString("en-US")}
        icon={<CalendarClock className="size-5" />}
        tone="warning"
        description="Future scheduled client meetings"
        isLoading={isLoading}
        isSelected={activeKpi === "upcoming"}
        onClick={onKpiClick ? () => onKpiClick("upcoming") : undefined}
      />

      <StatCard
        label="Converted"
        value={converted.toLocaleString("en-US")}
        icon={<CheckCircle2 className="size-5" />}
        tone="success"
        description="Closed-won business deals"
        isLoading={isLoading}
        isSelected={activeKpi === "converted"}
        onClick={onKpiClick ? () => onKpiClick("converted") : undefined}
      />

      <StatCard
        label="Not Interested"
        value={notInterested.toLocaleString("en-US")}
        icon={<UserX className="size-5" />}
        tone="default"
        description="Declined after call or meeting"
        isLoading={isLoading}
        isSelected={activeKpi === "not_interested"}
        onClick={onKpiClick ? () => onKpiClick("not_interested") : undefined}
      />
    </section>
  );
}
