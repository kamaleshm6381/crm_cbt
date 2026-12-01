import {
  CheckCircle2,
  Clock,
  PhoneCall,
  Users,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";

export type LeadKpiFilterKey =
  | "all"
  | "contacted"
  | "follow_ups_due"
  | "converted";

export interface LeadsKpiGridProps {
  readonly total: number;
  readonly contactedLeads?: number;
  readonly followUpsDue?: number;
  readonly converted: number;
  readonly newLeads?: number;
  readonly followUpLeads?: number;
  readonly meetingScheduledLeads?: number;
  readonly pendingFollowUps?: number;
  readonly upcomingMeetings?: number;
  readonly isLoading?: boolean;
  readonly activeKpi?: LeadKpiFilterKey;
  readonly onKpiClick?: (key: LeadKpiFilterKey) => void;
}

export function LeadsKpiGrid({
  total,
  contactedLeads,
  followUpsDue,
  converted,
  newLeads,
  pendingFollowUps,
  followUpLeads,
  isLoading = false,
  activeKpi = "all",
  onKpiClick,
}: LeadsKpiGridProps) {
  const resolvedContacted =
    contactedLeads ?? Math.max(0, total - (newLeads ?? 0));
  const resolvedFollowUpsDue =
    followUpsDue ?? pendingFollowUps ?? followUpLeads ?? 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Total Leads"
        value={total.toLocaleString("en-US")}
        icon={<Users className="size-5" />}
        tone="primary"
        description="All captured records"
        isLoading={isLoading}
        isSelected={activeKpi === "all"}
        onClick={onKpiClick ? () => onKpiClick("all") : undefined}
      />
      <StatCard
        label="Contacted Leads"
        value={resolvedContacted.toLocaleString("en-US")}
        icon={<PhoneCall className="size-5" />}
        tone="default"
        description="Outreach & calls initiated"
        isLoading={isLoading}
        isSelected={activeKpi === "contacted"}
        onClick={onKpiClick ? () => onKpiClick("contacted") : undefined}
      />
      <StatCard
        label="Follow-ups Due"
        value={resolvedFollowUpsDue.toLocaleString("en-US")}
        icon={<Clock className="size-5" />}
        tone="warning"
        description="Scheduled callbacks pending"
        isLoading={isLoading}
        isSelected={activeKpi === "follow_ups_due"}
        onClick={onKpiClick ? () => onKpiClick("follow_ups_due") : undefined}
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
    </div>
  );
}
