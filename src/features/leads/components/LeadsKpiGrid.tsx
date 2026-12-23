import {
  CheckCircle2,
  Clock,
  PhoneCall,
  Users,
} from "lucide-react";
import { StatCard } from "@/components/common/stat-card";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";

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
}: LeadsKpiGridProps) {
  const resolvedContacted =
    contactedLeads ?? Math.max(0, total - (newLeads ?? 0));
  const resolvedFollowUpsDue =
    followUpsDue ?? pendingFollowUps ?? followUpLeads ?? 0;

  return (
    <ResponsiveGrid columns={4} gap="md">
      <StatCard
        label="Total Leads"
        value={total.toLocaleString("en-US")}
        icon={<Users className="size-5" />}
        tone="primary"
        isLoading={isLoading}
      />
      <StatCard
        label="Contacted Leads"
        value={resolvedContacted.toLocaleString("en-US")}
        icon={<PhoneCall className="size-5" />}
        tone="default"
        isLoading={isLoading}
      />
      <StatCard
        label="Follow-ups Due"
        value={resolvedFollowUpsDue.toLocaleString("en-US")}
        icon={<Clock className="size-5" />}
        tone="warning"
        isLoading={isLoading}
      />
      <StatCard
        label="Converted"
        value={converted.toLocaleString("en-US")}
        icon={<CheckCircle2 className="size-5" />}
        tone="success"
        isLoading={isLoading}
      />
    </ResponsiveGrid>
  );
}
