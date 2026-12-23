"use client";

import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  AtSign,
  Briefcase,
  Building2,
  CalendarCheck2,
  CalendarClock,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  PhoneCall,
  Sparkles,
  User,
  UserCheck,
  Video,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import {
  CopyablePhoneLink,
  EntityDetailField,
  EntityDetailsActionMenu,
  EntityDetailsBody,
  EntityDetailsDialog,
  EntityDetailsHeader,
  EntityDetailsTabs,
  EntitySectionCard,
  type EntityTabItem,
} from "@/components/common/entity-details-dialog";
import { StatusBadge } from "@/components/common/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  LeadCallRecord,
  LeadEmployee,
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
  LeadTimelineEvent,
} from "../types/lead.types";
import {
  LEAD_MEETING_MODE_SHORT_LABELS,
  formatLeadLocation,
  getEmployeeById,
  getLatestCallForLead,
} from "../utils/lead-helpers";
import { LeadActivityFlowchart } from "./LeadActivityFlowchart";
import {
  CallOutcomeBadge,
  FollowUpStatusBadge,
  LeadPriorityBadge,
  LeadStatusBadge,
  MeetingStatusBadge,
} from "./LeadStatusBadge";

type DetailsTab = "overview" | "calls" | "follow-ups" | "meetings" | "timeline";

export interface LeadDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lead: LeadRecord | null;
  readonly employees: readonly LeadEmployee[];
  readonly calls: readonly LeadCallRecord[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly timeline: readonly LeadTimelineEvent[];
  readonly onEditLead?: (lead: LeadRecord) => void;
  readonly onAssignLead?: (lead: LeadRecord) => void;
  readonly onLogCall?: (lead: LeadRecord) => void;
  readonly onChangeStatus?: (lead: LeadRecord) => void;
  readonly statusActionLabel?: string;
  readonly onDeleteLead?: (lead: LeadRecord) => void;
  readonly onScheduleFollowUp?: (lead: LeadRecord) => void;
  readonly onEditFollowUp?: (
    lead: LeadRecord,
    followUp: LeadFollowUpRecord,
  ) => void;
  readonly onCompleteFollowUp?: (followUpId: string) => void;
  readonly onCancelFollowUp?: (followUpId: string) => void;
  readonly onScheduleMeeting?: (lead: LeadRecord) => void;
  readonly onEditMeeting?: (
    lead: LeadRecord,
    meeting: LeadMeetingRecord,
  ) => void;
  readonly onCompleteMeeting?: (meetingId: string) => void;
  readonly onCancelMeeting?: (meetingId: string) => void;
  readonly linkedClient?: {
    readonly id: string;
    readonly businessName: string;
  } | null;
  readonly onAddQuotationToClient?: (lead: LeadRecord) => void;
}

interface LeadDetailsDialogContentProps {
  readonly lead: LeadRecord;
  readonly employees: readonly LeadEmployee[];
  readonly calls: readonly LeadCallRecord[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly timeline: readonly LeadTimelineEvent[];
  readonly linkedClient?: {
    readonly id: string;
    readonly businessName: string;
  } | null;
  readonly onEditLead?: (lead: LeadRecord) => void;
  readonly onAssignLead?: (lead: LeadRecord) => void;
  readonly onLogCall?: (lead: LeadRecord) => void;
  readonly onChangeStatus?: (lead: LeadRecord) => void;
  readonly statusActionLabel?: string;
  readonly onDeleteLead?: (lead: LeadRecord) => void;
}

function LeadDetailsDialogContent({
  lead,
  employees,
  calls,
  followUps,
  meetings,
  timeline,
  linkedClient = null,
  onEditLead,
  onAssignLead,
  onLogCall,
  onChangeStatus,
  statusActionLabel = "Change Status",
  onDeleteLead,
}: LeadDetailsDialogContentProps) {
  const [activeTab, setActiveTab] = useState<DetailsTab>("overview");

  const assignedEmployee = getEmployeeById(employees, lead.assignedEmployeeId);

  const leadCalls = [...calls.filter((item) => item.leadId === lead.id)].sort(
    (a, b) => b.calledAt.localeCompare(a.calledAt),
  );
  const latestCall = getLatestCallForLead(leadCalls, lead);
  const previousCall = latestCall
    ? leadCalls.find((item) => item.id !== latestCall.id)
    : undefined;

  const leadFollowUps = followUps.filter((item) => item.leadId === lead.id);
  const pendingFollowUps = leadFollowUps.filter(
    (item) => item.status === "PENDING",
  );
  const historicalFollowUps = leadFollowUps.filter(
    (item) => item.status !== "PENDING",
  );

  const leadMeetings = meetings.filter((item) => item.leadId === lead.id);
  const activeMeetings = leadMeetings.filter(
    (item) => item.status === "SCHEDULED" || item.status === "RESCHEDULED",
  );
  const historicalMeetings = leadMeetings.filter(
    (item) => item.status !== "SCHEDULED" && item.status !== "RESCHEDULED",
  );

  const leadTimeline = timeline.filter((item) => item.leadId === lead.id);

  const tabs: ReadonlyArray<EntityTabItem<DetailsTab>> = [
    {
      id: "overview",
      label: "Overview",
      icon: <Building2 className="size-3.5" aria-hidden="true" />,
    },
    {
      id: "calls",
      label: "Call History",
      icon: <PhoneCall className="size-3.5" aria-hidden="true" />,
      count: leadCalls.length,
    },
    {
      id: "follow-ups",
      label: "Follow-ups",
      icon: <CalendarClock className="size-3.5" aria-hidden="true" />,
      count: leadFollowUps.length,
    },
    {
      id: "meetings",
      label: "Meetings",
      icon: <CalendarCheck2 className="size-3.5" aria-hidden="true" />,
      count: leadMeetings.length,
    },
    {
      id: "timeline",
      label: "Action Flow",
      icon: <Activity className="size-3.5" aria-hidden="true" />,
      count: leadTimeline.length,
    },
  ];

  return (
    <>
      <EntityDetailsHeader
        avatarSeed={lead.id}
        avatarText={lead.businessName}
        badges={
          <>
            <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
              {lead.id}
            </span>
            <LeadStatusBadge status={lead.status} />
            <LeadPriorityBadge priority={lead.priority} />
            <Badge
              variant="outline"
              className="rounded-full bg-surface text-[11px] font-normal text-muted-foreground"
            >
              {lead.source}
            </Badge>
          </>
        }
        title={lead.businessName}
        subtitle={
          <>
            <span>{lead.businessCategory}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3 text-muted-foreground/80" />
              {formatLeadLocation(lead)}
            </span>
            {lead.pincode ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px]">
                  PIN {lead.pincode}
                </span>
              </>
            ) : null}
          </>
        }
        actions={
          <div className="flex items-center gap-2">
            {lead.status === "CONVERTED" && linkedClient ? (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link href={`/admin/clients/${linkedClient.id}` as Route} />
                }
                className="h-9 gap-1.5 rounded-xl border-success/35 bg-success/10 text-success hover:bg-success/15"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                <span>Client · {linkedClient.id}</span>
              </Button>
            ) : null}
            <EntityDetailsActionMenu
              label={`${lead.id} Actions`}
              onEdit={onEditLead ? () => onEditLead(lead) : undefined}
              onLogCall={onLogCall ? () => onLogCall(lead) : undefined}
              onChangeStatus={
                onChangeStatus ? () => onChangeStatus(lead) : undefined
              }
              statusActionLabel={statusActionLabel}
              onAssignEmployee={
                onAssignLead ? () => onAssignLead(lead) : undefined
              }
              onDelete={onDeleteLead ? () => onDeleteLead(lead) : undefined}
              deleteLabel="Delete Lead"
            />
          </div>
        }
      />

      <EntityDetailsTabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        ariaLabel="Lead details tabs"
      />

      <EntityDetailsBody>
        {activeTab === "overview" ? (
          <div className="space-y-5">
            {/* Activity Pulse KPI Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => setActiveTab("calls")}
                className="group flex items-center justify-between rounded-2xl border border-border/80 bg-card p-3.5 text-left shadow-card transition-all hover:border-primary/40 hover:shadow-elevated"
              >
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Calls Logged
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold text-foreground tabular-nums">
                    {leadCalls.length}
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <PhoneCall className="size-4" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("follow-ups")}
                className="group flex items-center justify-between rounded-2xl border border-border/80 bg-card p-3.5 text-left shadow-card transition-all hover:border-warning/50 hover:shadow-elevated"
              >
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Follow-ups
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold text-foreground tabular-nums">
                    {leadFollowUps.length}
                    {pendingFollowUps.length > 0 ? (
                      <span className="ml-1.5 text-[11px] font-medium text-amber-700 dark:text-warning">
                        ({pendingFollowUps.length} due)
                      </span>
                    ) : null}
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-warning/15 text-amber-700 dark:text-warning">
                  <CalendarClock className="size-4" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("meetings")}
                className="group flex items-center justify-between rounded-2xl border border-border/80 bg-card p-3.5 text-left shadow-card transition-all hover:border-info/50 hover:shadow-elevated"
              >
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Meetings
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold text-foreground tabular-nums">
                    {leadMeetings.length}
                    {activeMeetings.length > 0 ? (
                      <span className="ml-1.5 text-[11px] font-medium text-primary">
                        ({activeMeetings.length} active)
                      </span>
                    ) : null}
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-info/15 text-info">
                  <CalendarCheck2 className="size-4" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("timeline")}
                className="group flex items-center justify-between rounded-2xl border border-primary/25 bg-primary/[0.04] p-3.5 text-left shadow-card transition-all hover:border-primary/50 hover:bg-primary/[0.08]"
              >
                <div>
                  <p className="text-[11px] font-medium text-primary">
                    Action Flow
                  </p>
                  <p className="mt-1 font-heading text-xl font-semibold text-foreground tabular-nums">
                    {leadTimeline.length}
                  </p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                  <Activity className="size-4" aria-hidden="true" />
                </span>
              </button>
            </div>

            {/* 2-Column Workspace Grid */}
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <EntitySectionCard
                  title="Business & Contact Details"
                  icon={<User className="size-3.5" aria-hidden="true" />}
                >
                  <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    <EntityDetailField
                      label="Contact Person"
                      value={lead.contactPerson || "Not specified"}
                    />
                    <EntityDetailField
                      label="Required Service"
                      value={
                        <span className="inline-flex items-center gap-1.5">
                          <Briefcase className="size-3.5 text-primary" />
                          <span>{lead.requiredService}</span>
                        </span>
                      }
                    />
                    <EntityDetailField
                      label="Primary Phone"
                      value={<CopyablePhoneLink phone={lead.phone} />}
                    />
                    <EntityDetailField
                      label="Alternate Phone"
                      value={
                        lead.alternatePhone ? (
                          <CopyablePhoneLink
                            phone={lead.alternatePhone}
                            showIcon={false}
                          />
                        ) : (
                          <span className="font-normal text-muted-foreground">
                            —
                          </span>
                        )
                      }
                    />
                    <EntityDetailField
                      label="Location"
                      value={
                        <div className="space-y-0.5">
                          <p>{formatLeadLocation(lead)}</p>
                          {lead.state || lead.pincode ? (
                            <p className="text-xs font-normal text-muted-foreground">
                              {[
                                lead.state,
                                lead.pincode ? `PIN ${lead.pincode}` : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          ) : null}
                        </div>
                      }
                    />
                    <EntityDetailField
                      label="Full Address"
                      value={
                        <span
                          className={cn(
                            "block text-xs leading-relaxed",
                            lead.fullAddress
                              ? "font-normal text-foreground"
                              : "font-normal text-muted-foreground italic",
                          )}
                        >
                          {lead.fullAddress || "No street address recorded"}
                        </span>
                      }
                    />

                    {lead.description ? (
                      <div className="sm:col-span-2">
                        <dt className="text-[11px] font-medium text-muted-foreground">
                          Requirement Notes
                        </dt>
                        <dd className="mt-1.5 rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5 text-xs leading-relaxed font-normal text-foreground">
                          {lead.description}
                        </dd>
                      </div>
                    ) : null}

                    {lead.googleMapsUrl ||
                    lead.websiteUrl ||
                    lead.instagramUrl ? (
                      <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3 sm:col-span-2">
                        {lead.googleMapsUrl ? (
                          <a
                            href={lead.googleMapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle/50 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                          >
                            <MapPin className="size-3.5" />
                            <span>Google Maps</span>
                            <ExternalLink className="size-3 opacity-70" />
                          </a>
                        ) : null}
                        {lead.websiteUrl ? (
                          <a
                            href={lead.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle/50 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                          >
                            <Globe className="size-3.5" />
                            <span>Website</span>
                            <ExternalLink className="size-3 opacity-70" />
                          </a>
                        ) : null}
                        {lead.instagramUrl ? (
                          <a
                            href={lead.instagramUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle/50 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                          >
                            <AtSign className="size-3.5" />
                            <span>Instagram</span>
                            <ExternalLink className="size-3 opacity-70" />
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </dl>
                </EntitySectionCard>

                {leadTimeline[0] ? (
                  <EntitySectionCard
                    title="Latest Activity"
                    icon={<Sparkles className="size-3.5" aria-hidden="true" />}
                    action={
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setActiveTab("timeline")}
                        className="h-7 gap-1 px-2 text-xs text-primary"
                      >
                        <span>Full Action Flow</span>
                        <ArrowRight className="size-3" />
                      </Button>
                    }
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-semibold text-foreground">
                          {leadTimeline[0].title}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {leadTimeline[0].description}
                        </p>
                      </div>
                      <time className="shrink-0 rounded-lg bg-surface-subtle px-2 py-1 text-[11px] font-medium text-muted-foreground tabular-nums">
                        {formatDate(leadTimeline[0].timestamp, "MMM d, h:mm a")}
                      </time>
                    </div>
                  </EntitySectionCard>
                ) : null}
              </div>

              <div className="space-y-5 lg:col-span-5">
                <EntitySectionCard
                  title="Pipeline & Call Transition"
                  icon={<PhoneCall className="size-3.5" aria-hidden="true" />}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <LeadStatusBadge status={lead.status} size="md" />
                      {latestCall ? (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          Ref: {latestCall.id}
                        </span>
                      ) : null}
                    </div>

                    {lead.status === "IN_FUTURE" ? (
                      <div className="rounded-xl border border-primary/25 bg-primary/[0.05] px-3 py-2 text-xs">
                        <p className="font-semibold text-primary">
                          Future Reconnect Window
                        </p>
                        <p className="mt-0.5 text-foreground">
                          {lead.futureContactDate
                            ? formatDate(lead.futureContactDate, "MMM d, yyyy")
                            : "Optional (no date set)"}
                          {lead.futurePeriodLabel
                            ? ` · ${lead.futurePeriodLabel}`
                            : ""}
                        </p>
                      </div>
                    ) : null}

                    {latestCall ? (
                      <div className="space-y-2 rounded-xl border border-border/70 bg-background/70 p-3">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <LeadStatusBadge
                            status={
                              previousCall?.outcome ?? latestCall.previousStatus
                            }
                            size="sm"
                          />
                          <ArrowRight className="size-3 text-muted-foreground" />
                          <CallOutcomeBadge
                            outcome={latestCall.outcome}
                            size="sm"
                          />
                        </div>
                        {latestCall.notes ? (
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {latestCall.notes}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-border bg-background/50 px-3 py-2.5 text-xs text-muted-foreground">
                        No outbound call logged yet.
                      </p>
                    )}
                  </div>
                </EntitySectionCard>

                <EntitySectionCard
                  title="Account Ownership"
                  icon={<UserCheck className="size-3.5" aria-hidden="true" />}
                >
                  <div className="space-y-3.5">
                    {assignedEmployee ? (
                      <div className="flex items-center gap-3">
                        <Avatar className="size-10 border border-border">
                          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                            {assignedEmployee.initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {assignedEmployee.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {assignedEmployee.role} ·{" "}
                            {assignedEmployee.territory}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-border bg-background/50 px-3 py-2.5">
                        <span className="text-xs text-muted-foreground italic">
                          Unassigned lead
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-3 text-xs">
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          Lead Added
                        </p>
                        <p className="mt-0.5 font-medium text-foreground tabular-nums">
                          {formatDate(lead.createdAt, "MMM d, yyyy")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          Last Activity
                        </p>
                        <p className="mt-0.5 font-medium text-foreground tabular-nums">
                          {formatDate(lead.lastActivityAt, "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                  </div>
                </EntitySectionCard>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === "calls" ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-card">
              <p className="text-xs text-muted-foreground">
                Complete call history for{" "}
                <strong className="font-medium text-foreground">
                  {lead.businessName}
                </strong>
                . The most recent outcome defines the active pipeline stage.
              </p>
            </div>

            {leadCalls.length === 0 ? (
              <EmptyState
                compact
                title="No call logs yet"
                description="Call outcomes and notes recorded for this lead appear here."
              />
            ) : (
              <ul className="space-y-3">
                {leadCalls.map((call, index) => {
                  const emp = getEmployeeById(employees, call.employeeId);
                  const isLatest =
                    call.id === lead.latestCallId ||
                    (!lead.latestCallId && index === 0);
                  return (
                    <li
                      key={call.id}
                      className={cn(
                        "rounded-2xl border bg-card p-4 text-sm shadow-card",
                        isLatest
                          ? "border-primary/35 ring-1 ring-primary/10"
                          : "border-border/80",
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                            {call.id}
                          </span>
                          <CallOutcomeBadge outcome={call.outcome} />
                          <StatusBadge
                            tone={isLatest ? "info" : "muted"}
                            size="sm"
                          >
                            {isLatest ? "Latest Outcome" : "Previous Call"}
                          </StatusBadge>
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                            <Clock className="size-3" />
                            {call.durationMinutes} min
                          </span>
                        </div>
                        <time className="text-xs text-muted-foreground tabular-nums">
                          {formatDate(call.calledAt, "MMM d, yyyy · h:mm a")}
                        </time>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span>Transition:</span>
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono font-medium text-foreground">
                          {call.previousStatus}
                        </span>
                        <ArrowRight className="size-3" />
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono font-medium text-primary">
                          {call.outcome}
                        </span>
                      </div>

                      <p className="mt-2.5 text-sm leading-relaxed text-foreground">
                        {call.notes}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                        <span>Logged by {emp?.name ?? "Unknown"}</span>
                        {call.scheduledDate ? (
                          <span className="font-medium text-primary tabular-nums">
                            {call.meetingId
                              ? `Meeting (${call.meetingId})`
                              : `Follow-up (${call.followUpId ?? "Scheduled"})`}
                            : {call.scheduledDate} {call.scheduledTime ?? ""}
                          </span>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : null}

        {activeTab === "follow-ups" ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-card">
              <p className="text-xs text-muted-foreground">
                Follow-up callback schedule for{" "}
                <strong className="font-medium text-foreground">
                  {lead.businessName}
                </strong>
                .
              </p>
            </div>

            {leadFollowUps.length === 0 ? (
              <EmptyState
                compact
                title="No follow-ups recorded"
                description="Scheduled callbacks and completed follow-up history appear here."
              />
            ) : (
              <div className="space-y-5">
                {pendingFollowUps.length > 0 ? (
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Pending Follow-ups ({pendingFollowUps.length})
                    </h4>
                    {pendingFollowUps.map((fu) => {
                      const emp = getEmployeeById(employees, fu.employeeId);
                      return (
                        <div
                          key={fu.id}
                          className="rounded-2xl border border-warning/35 bg-card p-4 text-sm shadow-card"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {fu.id}
                              </span>
                              <FollowUpStatusBadge status={fu.status} />
                              <span className="rounded-md bg-warning/15 px-2 py-0.5 text-xs font-medium text-amber-800 tabular-nums dark:text-warning">
                                {fu.followUpDate} · {fu.followUpTime}
                              </span>
                            </div>
                            <p className="font-semibold text-foreground">
                              {fu.title}
                            </p>
                            {fu.notes ? (
                              <p className="text-xs leading-relaxed text-muted-foreground">
                                {fu.notes}
                              </p>
                            ) : null}
                            <p className="text-xs text-muted-foreground">
                              Assigned to {emp?.name ?? "Employee"}
                              {fu.sourceCallId
                                ? ` · From ${fu.sourceCallId}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {historicalFollowUps.length > 0 ? (
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Follow-up History ({historicalFollowUps.length})
                    </h4>
                    {historicalFollowUps.map((fu) => {
                      const emp = getEmployeeById(employees, fu.employeeId);
                      return (
                        <div
                          key={fu.id}
                          className="rounded-2xl border border-border/80 bg-card p-3.5 text-sm shadow-2xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <FollowUpStatusBadge status={fu.status} />
                              <span className="font-medium text-foreground">
                                {fu.title}
                              </span>
                            </div>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {fu.followUpDate} · {fu.followUpTime}
                            </span>
                          </div>
                          {fu.notes ? (
                            <p className="mt-1.5 text-xs text-muted-foreground">
                              {fu.notes}
                            </p>
                          ) : null}
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            Owner: {emp?.name ?? "Employee"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        {activeTab === "meetings" ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-card">
              <p className="text-xs text-muted-foreground">
                Meeting bookings and outcomes for{" "}
                <strong className="font-medium text-foreground">
                  {lead.businessName}
                </strong>
                .
              </p>
            </div>

            {leadMeetings.length === 0 ? (
              <EmptyState
                compact
                title="No meetings scheduled"
                description="Scheduled and past meetings for this lead appear here."
              />
            ) : (
              <div className="space-y-5">
                {activeMeetings.length > 0 ? (
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Upcoming & Active Meetings ({activeMeetings.length})
                    </h4>
                    {activeMeetings.map((mtg) => {
                      const emp = getEmployeeById(employees, mtg.employeeId);
                      const mode = mtg.meetingMode ?? "IN_PERSON";
                      return (
                        <div
                          key={mtg.id}
                          className="rounded-2xl border border-primary/30 bg-card p-4 text-sm shadow-card"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {mtg.id}
                              </span>
                              <MeetingStatusBadge status={mtg.status} />
                              <Badge
                                variant="outline"
                                className="gap-1 bg-surface-subtle/60 text-[11px]"
                              >
                                {mode === "ONLINE" ? (
                                  <Video className="size-3 text-primary" />
                                ) : (
                                  <MapPin className="size-3 text-primary" />
                                )}
                                {LEAD_MEETING_MODE_SHORT_LABELS[mode]}
                              </Badge>
                              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary tabular-nums">
                                {mtg.meetingDate} · {mtg.meetingTime}
                              </span>
                            </div>
                            <p className="font-semibold text-foreground">
                              {mtg.title}
                            </p>
                            {mtg.location ? (
                              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPin className="size-3" />
                                <span>{mtg.location}</span>
                              </p>
                            ) : null}
                            {mtg.notes ? (
                              <p className="text-xs leading-relaxed text-muted-foreground">
                                {mtg.notes}
                              </p>
                            ) : null}
                            <p className="text-xs text-muted-foreground">
                              Host: {emp?.name ?? "Employee"}
                              {mtg.sourceCallId
                                ? ` · Booked from ${mtg.sourceCallId}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {historicalMeetings.length > 0 ? (
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Past Meetings ({historicalMeetings.length})
                    </h4>
                    {historicalMeetings.map((mtg) => {
                      const emp = getEmployeeById(employees, mtg.employeeId);
                      const mode = mtg.meetingMode ?? "IN_PERSON";
                      return (
                        <div
                          key={mtg.id}
                          className="rounded-2xl border border-border/80 bg-card p-3.5 text-sm shadow-2xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <MeetingStatusBadge status={mtg.status} />
                              <Badge variant="outline" className="text-[10px]">
                                {LEAD_MEETING_MODE_SHORT_LABELS[mode]}
                              </Badge>
                              <span className="font-medium text-foreground">
                                {mtg.title}
                              </span>
                            </div>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {mtg.meetingDate} · {mtg.meetingTime}
                            </span>
                          </div>
                          {mtg.location ? (
                            <p className="mt-1.5 text-xs text-muted-foreground">
                              Location: {mtg.location}
                            </p>
                          ) : null}
                          {mtg.notes ? (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {mtg.notes}
                            </p>
                          ) : null}
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            Host: {emp?.name ?? "Employee"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        {activeTab === "timeline" ? (
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-card">
            <LeadActivityFlowchart lead={lead} events={leadTimeline} />
          </div>
        ) : null}
      </EntityDetailsBody>
    </>
  );
}

export function LeadDetailsDrawer({
  open,
  onOpenChange,
  lead,
  employees,
  calls,
  followUps,
  meetings,
  timeline,
  linkedClient = null,
  onEditLead,
  onAssignLead,
  onLogCall,
  onChangeStatus,
  statusActionLabel,
  onDeleteLead,
}: LeadDetailsDrawerProps) {
  return (
    <EntityDetailsDialog
      open={open && lead !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onOpenChange(false);
        }
      }}
    >
      {lead ? (
        <LeadDetailsDialogContent
          key={lead.id}
          lead={lead}
          employees={employees}
          calls={calls}
          followUps={followUps}
          meetings={meetings}
          timeline={timeline}
          linkedClient={linkedClient}
          onEditLead={onEditLead}
          onAssignLead={onAssignLead}
          onLogCall={onLogCall}
          onChangeStatus={onChangeStatus}
          statusActionLabel={statusActionLabel}
          onDeleteLead={onDeleteLead}
        />
      ) : null}
    </EntityDetailsDialog>
  );
}
