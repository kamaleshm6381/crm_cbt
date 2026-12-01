"use client";

import { useState } from "react";
import {
  ArrowRight,
  AtSign,
  CalendarCheck2,
  CalendarClock,
  Check,
  Edit,
  ExternalLink,
  Globe,
  MapPin,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  UserCheck,
} from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge } from "@/components/common/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDate, getInitials } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  LeadCallRecord,
  LeadEmployee,
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
  LeadTimelineEvent,
} from "../types/lead.types";
import { LeadActivityFlowchart } from "./LeadActivityFlowchart";
import {
  formatLeadLocation,
  getEmployeeById,
  getLatestCallForLead,
} from "../utils/lead-helpers";
import {
  CallOutcomeBadge,
  FollowUpStatusBadge,
  LeadPriorityBadge,
  LeadStatusBadge,
  MeetingStatusBadge,
} from "./LeadStatusBadge";

type DrawerTab = "overview" | "calls" | "follow-ups" | "meetings" | "timeline";

export interface LeadDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly lead: LeadRecord | null;
  readonly employees: readonly LeadEmployee[];
  readonly calls: readonly LeadCallRecord[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly timeline: readonly LeadTimelineEvent[];
  readonly onEditLead: (lead: LeadRecord) => void;
  readonly onAssignLead: (lead: LeadRecord) => void;
  readonly onLogCall: (lead: LeadRecord) => void;
  readonly onScheduleFollowUp: (lead: LeadRecord) => void;
  readonly onEditFollowUp: (
    lead: LeadRecord,
    followUp: LeadFollowUpRecord,
  ) => void;
  readonly onCompleteFollowUp: (followUpId: string) => void;
  readonly onCancelFollowUp: (followUpId: string) => void;
  readonly onScheduleMeeting: (lead: LeadRecord) => void;
  readonly onEditMeeting: (
    lead: LeadRecord,
    meeting: LeadMeetingRecord,
  ) => void;
  readonly onCompleteMeeting: (meetingId: string) => void;
  readonly onCancelMeeting: (meetingId: string) => void;
}

const PROFILE_ACCENT_CLASSES = [
  "border-primary/30 bg-primary/10 text-primary",
  "border-info/30 bg-info/10 text-info",
  "border-success/30 bg-success/10 text-success",
  "border-warning/35 bg-warning/15 text-amber-700 dark:text-warning",
] as const;

function getProfileAccentClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return PROFILE_ACCENT_CLASSES[hash % PROFILE_ACCENT_CLASSES.length]!;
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
  onEditLead,
  onAssignLead,
  onLogCall,
  onScheduleFollowUp,
  onEditFollowUp,
  onCompleteFollowUp,
  onCancelFollowUp,
  onScheduleMeeting,
  onEditMeeting,
  onCompleteMeeting,
  onCancelMeeting,
}: LeadDetailsDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>("overview");
  const [cancelFollowUpTarget, setCancelFollowUpTarget] =
    useState<LeadFollowUpRecord | null>(null);
  const [cancelMeetingTarget, setCancelMeetingTarget] =
    useState<LeadMeetingRecord | null>(null);

  if (!lead) {
    return null;
  }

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

  const tabs: ReadonlyArray<{
    readonly id: DrawerTab;
    readonly label: string;
    readonly count?: number;
  }> = [
    { id: "overview", label: "Overview" },
    { id: "calls", label: "Call History", count: leadCalls.length },
    { id: "follow-ups", label: "Follow-ups", count: leadFollowUps.length },
    { id: "meetings", label: "Meetings", count: leadMeetings.length },
    { id: "timeline", label: "Action Flow", count: leadTimeline.length },
  ];

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 border-l border-border bg-surface p-0 sm:max-w-2xl"
        >
          <SheetHeader className="border-b border-border bg-background/60 px-6 py-5 pr-12">
            <div className="flex items-start gap-3.5">
              <div
                aria-hidden="true"
                className={cn(
                  "flex size-12 shrink-0 items-center justify-center rounded-xl border font-heading text-sm font-bold tracking-tight shadow-2xs",
                  getProfileAccentClass(lead.id),
                )}
              >
                {getInitials(lead.businessName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    {lead.id}
                  </span>
                  <LeadStatusBadge status={lead.status} />
                  <LeadPriorityBadge priority={lead.priority} />
                  <Badge variant="outline" className="text-[11px] font-normal">
                    {lead.source}
                  </Badge>
                </div>
                <SheetTitle className="mt-1 truncate font-heading text-xl font-semibold text-foreground">
                  {lead.businessName}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  {lead.businessCategory} · {formatLeadLocation(lead)}
                </SheetDescription>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => onLogCall(lead)}
                className="h-8 gap-1.5"
              >
                <PhoneCall className="size-3.5" />
                <span>Log Call</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onScheduleFollowUp(lead)}
                className="h-8 gap-1.5 bg-surface"
              >
                <CalendarClock className="size-3.5" />
                <span>Follow-up</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onScheduleMeeting(lead)}
                className="h-8 gap-1.5 bg-surface"
              >
                <CalendarCheck2 className="size-3.5" />
                <span>Meeting</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onAssignLead(lead)}
                className="h-8 gap-1.5 bg-surface"
              >
                <UserCheck className="size-3.5" />
                <span>Assign</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEditLead(lead)}
                className="h-8 gap-1.5 bg-surface"
              >
                <Edit className="size-3.5" />
                <span>Edit</span>
              </Button>
            </div>
          </SheetHeader>

          <div
            role="tablist"
            aria-label="Lead details tabs"
            className="flex overflow-x-auto border-b border-border bg-surface px-4 sm:px-6"
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium transition-colors outline-none focus-visible:text-primary",
                    selected
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                        selected
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {tab.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {activeTab === "overview" ? (
              <div className="space-y-5">
                {/* 1. Activity Pulse Strip */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab("calls")}
                    className="rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
                  >
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Calls Logged
                    </p>
                    <p className="mt-0.5 font-heading text-lg font-semibold text-foreground tabular-nums">
                      {leadCalls.length}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("follow-ups")}
                    className="rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
                  >
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Follow-ups
                    </p>
                    <p className="mt-0.5 font-heading text-lg font-semibold text-foreground tabular-nums">
                      {leadFollowUps.length}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("meetings")}
                    className="rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
                  >
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Meetings
                    </p>
                    <p className="mt-0.5 font-heading text-lg font-semibold text-foreground tabular-nums">
                      {leadMeetings.length}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("timeline")}
                    className="rounded-xl border border-primary/25 bg-primary/[0.04] px-3.5 py-2.5 text-left transition-colors hover:border-primary/50 hover:bg-primary/10"
                  >
                    <p className="text-[11px] font-medium text-primary">
                      Action Flow
                    </p>
                    <p className="mt-0.5 font-heading text-lg font-semibold text-foreground tabular-nums">
                      {leadTimeline.length}
                    </p>
                  </button>
                </div>

                {/* 2. Pipeline Status & Ownership */}
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Pipeline Status
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onLogCall(lead)}
                        className="h-6 px-2 text-xs text-primary"
                      >
                        Update via Call
                      </Button>
                    </div>
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <LeadStatusBadge status={lead.status} size="md" />
                        {latestCall ? (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            Ref: {latestCall.id}
                          </span>
                        ) : null}
                      </div>
                      {latestCall ? (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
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
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Awaiting initial outbound call.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Account Owner
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onAssignLead(lead)}
                        className="h-6 px-2 text-xs text-primary"
                      >
                        Change
                      </Button>
                    </div>
                    {assignedEmployee ? (
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8 border border-border">
                          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                            {assignedEmployee.initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {assignedEmployee.name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {assignedEmployee.territory}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">
                        Unassigned
                      </span>
                    )}
                    <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        Added {formatDate(lead.createdAt, "MMM d, yyyy")}
                      </span>
                      <span>
                        Active {formatDate(lead.lastActivityAt, "MMM d")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Upcoming Schedule */}
                {pendingFollowUps.length > 0 || activeMeetings.length > 0 ? (
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-warning/30 bg-warning/5 p-3.5">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Next Follow-up
                      </p>
                      {pendingFollowUps[0] ? (
                        <div className="mt-1.5 space-y-1 text-xs">
                          <p className="font-medium text-foreground">
                            {pendingFollowUps[0].title}
                          </p>
                          <p className="font-medium text-amber-700 tabular-nums dark:text-warning">
                            {pendingFollowUps[0].followUpDate} ·{" "}
                            {pendingFollowUps[0].followUpTime}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          No pending follow-ups.
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-primary/25 bg-accent/30 p-3.5">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Next Meeting
                      </p>
                      {activeMeetings[0] ? (
                        <div className="mt-1.5 space-y-1 text-xs">
                          <p className="font-medium text-foreground">
                            {activeMeetings[0].title}
                          </p>
                          <p className="font-medium text-primary tabular-nums">
                            {activeMeetings[0].meetingDate} ·{" "}
                            {activeMeetings[0].meetingTime}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          No meetings scheduled.
                        </p>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* 4. Unified Business Profile & Location */}
                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    Business Profile & Contact Details
                  </h3>
                  <dl className="grid gap-x-6 gap-y-4 rounded-xl border border-border bg-background/60 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Contact Person
                      </dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {lead.contactPerson}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Required Service
                      </dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {lead.requiredService}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Primary Phone
                      </dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-foreground tabular-nums">
                        <Phone className="size-3.5 text-muted-foreground" />
                        <span>{lead.phone}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Alternate Phone
                      </dt>
                      <dd className="mt-0.5 text-foreground tabular-nums">
                        {lead.alternatePhone ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Area / Town / District
                      </dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {formatLeadLocation(lead)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Full Address
                      </dt>
                      <dd className="mt-0.5 text-muted-foreground">
                        {lead.fullAddress ?? "Not provided"}
                      </dd>
                    </div>
                    {lead.description ? (
                      <div className="border-t border-border/60 pt-3 sm:col-span-2">
                        <dt className="text-[11px] font-medium text-muted-foreground">
                          Lead Notes
                        </dt>
                        <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">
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
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-accent"
                          >
                            <MapPin className="size-3.5" />
                            <span>Google Maps</span>
                            <ExternalLink className="size-3" />
                          </a>
                        ) : null}
                        {lead.websiteUrl ? (
                          <a
                            href={lead.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-accent"
                          >
                            <Globe className="size-3.5" />
                            <span>Website</span>
                            <ExternalLink className="size-3" />
                          </a>
                        ) : null}
                        {lead.instagramUrl ? (
                          <a
                            href={lead.instagramUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-accent"
                          >
                            <AtSign className="size-3.5" />
                            <span>Instagram</span>
                            <ExternalLink className="size-3" />
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </dl>
                </div>

                {/* 5. Latest Action Preview */}
                {leadTimeline[0] ? (
                  <div className="rounded-xl border border-border bg-background/60 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Latest Action in Flow Chart
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setActiveTab("timeline")}
                        className="h-7 gap-1 px-2 text-xs text-primary"
                      >
                        <span>View Full Flow Chart</span>
                        <ArrowRight className="size-3" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">
                        {leadTimeline[0].title}
                      </p>
                      <time className="text-xs text-muted-foreground tabular-nums">
                        {formatDate(leadTimeline[0].timestamp, "MMM d, h:mm a")}
                      </time>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {leadTimeline[0].description}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {activeTab === "calls" ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Immutable call log for {lead.businessName}. Latest outcome
                    sets lead status.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onLogCall(lead)}
                    className="h-8 shrink-0 gap-1.5"
                  >
                    <PhoneCall className="size-3.5" />
                    <span>Log New Call</span>
                  </Button>
                </div>

                {leadCalls.length === 0 ? (
                  <EmptyState
                    compact
                    title="No call logs yet"
                    description="Record your first call outcome and notes for this lead."
                    action={
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onLogCall(lead)}
                      >
                        Record Call
                      </Button>
                    }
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
                            "rounded-xl border p-4 text-sm",
                            isLatest
                              ? "border-primary/30 bg-accent/25"
                              : "border-border bg-background/50",
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-medium text-muted-foreground">
                                {call.id}
                              </span>
                              <CallOutcomeBadge outcome={call.outcome} />
                              <StatusBadge
                                tone={isLatest ? "info" : "muted"}
                                size="sm"
                              >
                                {isLatest ? "Latest Outcome" : "Previous Call"}
                              </StatusBadge>
                              <span className="text-xs text-muted-foreground tabular-nums">
                                {call.durationMinutes} min
                              </span>
                            </div>
                            <time className="text-xs text-muted-foreground">
                              {formatDate(call.calledAt, "MMM d, yyyy h:mm a")}
                            </time>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span>Status transition:</span>
                            <span className="font-mono font-medium text-foreground">
                              {call.previousStatus}
                            </span>
                            <ArrowRight className="size-3" />
                            <span className="font-mono font-medium text-foreground">
                              {call.outcome}
                            </span>
                          </div>

                          <p className="mt-2 text-foreground">{call.notes}</p>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>Logged by {emp?.name ?? "Unknown"}</span>
                            {call.scheduledDate ? (
                              <span className="font-medium text-foreground tabular-nums">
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
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Dedicated follow-up callback schedule for {lead.businessName}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onScheduleFollowUp(lead)}
                    className="h-8 shrink-0 gap-1.5"
                  >
                    <Plus className="size-3.5" />
                    <span>Schedule Follow-up</span>
                  </Button>
                </div>

                {leadFollowUps.length === 0 ? (
                  <EmptyState
                    compact
                    title="No follow-ups recorded"
                    description="Log a call with FOLLOW_UP or schedule a callback reminder."
                    action={
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onScheduleFollowUp(lead)}
                      >
                        Schedule Follow-up
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-5">
                    {pendingFollowUps.length > 0 ? (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                          Pending Follow-ups ({pendingFollowUps.length})
                        </h4>
                        {pendingFollowUps.map((fu) => {
                          const emp = getEmployeeById(employees, fu.employeeId);
                          return (
                            <div
                              key={fu.id}
                              className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[11px] text-muted-foreground">
                                      {fu.id}
                                    </span>
                                    <FollowUpStatusBadge status={fu.status} />
                                    <span className="text-xs font-medium text-foreground tabular-nums">
                                      {fu.followUpDate} · {fu.followUpTime}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 font-medium text-foreground">
                                    {fu.title}
                                  </p>
                                  {fu.notes ? (
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      {fu.notes}
                                    </p>
                                  ) : null}
                                  <p className="mt-1.5 text-xs text-muted-foreground">
                                    Assigned to {emp?.name ?? "Employee"}
                                    {fu.sourceCallId
                                      ? ` · Created from ${fu.sourceCallId}`
                                      : ""}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onEditFollowUp(lead, fu)}
                                    className="h-7 gap-1 bg-surface px-2 text-xs"
                                  >
                                    <Pencil className="size-3" />
                                    <span>Edit</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => onCompleteFollowUp(fu.id)}
                                    className="h-7 gap-1 px-2 text-xs"
                                  >
                                    <Check className="size-3" />
                                    <span>Complete</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setCancelFollowUpTarget(fu)}
                                    className="h-7 px-2 text-xs text-danger hover:bg-danger/10 hover:text-danger"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}

                    {historicalFollowUps.length > 0 ? (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                          Follow-up History ({historicalFollowUps.length})
                        </h4>
                        {historicalFollowUps.map((fu) => {
                          const emp = getEmployeeById(employees, fu.employeeId);
                          return (
                            <div
                              key={fu.id}
                              className="rounded-xl border border-border bg-background/50 p-3.5 text-sm"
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
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {fu.notes}
                                </p>
                              ) : null}
                              <p className="mt-1 text-xs text-muted-foreground">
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
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Separate meeting booking history for {lead.businessName}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onScheduleMeeting(lead)}
                    className="h-8 shrink-0 gap-1.5"
                  >
                    <CalendarCheck2 className="size-3.5" />
                    <span>Schedule Meeting</span>
                  </Button>
                </div>

                {leadMeetings.length === 0 ? (
                  <EmptyState
                    compact
                    title="No meetings scheduled"
                    description="Log a call with MEETING_SCHEDULED or book a client meeting directly."
                    action={
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onScheduleMeeting(lead)}
                      >
                        Schedule Meeting
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-5">
                    {activeMeetings.length > 0 ? (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                          Upcoming & Active Meetings ({activeMeetings.length})
                        </h4>
                        {activeMeetings.map((mtg) => {
                          const emp = getEmployeeById(employees, mtg.employeeId);
                          return (
                            <div
                              key={mtg.id}
                              className="rounded-xl border border-primary/25 bg-accent/30 p-4 text-sm"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[11px] text-muted-foreground">
                                      {mtg.id}
                                    </span>
                                    <MeetingStatusBadge status={mtg.status} />
                                    <span className="text-xs font-medium text-foreground tabular-nums">
                                      {mtg.meetingDate} · {mtg.meetingTime}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 font-medium text-foreground">
                                    {mtg.title}
                                  </p>
                                  {mtg.location ? (
                                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                      <MapPin className="size-3" />
                                      <span>{mtg.location}</span>
                                    </p>
                                  ) : null}
                                  {mtg.notes ? (
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      {mtg.notes}
                                    </p>
                                  ) : null}
                                  <p className="mt-1.5 text-xs text-muted-foreground">
                                    Host: {emp?.name ?? "Employee"}
                                    {mtg.sourceCallId
                                      ? ` · Booked from ${mtg.sourceCallId}`
                                      : ""}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onEditMeeting(lead, mtg)}
                                    className="h-7 gap-1 bg-surface px-2 text-xs"
                                  >
                                    <Pencil className="size-3" />
                                    <span>Reschedule</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => onCompleteMeeting(mtg.id)}
                                    className="h-7 gap-1 px-2 text-xs"
                                  >
                                    <Check className="size-3" />
                                    <span>Complete</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setCancelMeetingTarget(mtg)}
                                    className="h-7 px-2 text-xs text-danger hover:bg-danger/10 hover:text-danger"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}

                    {historicalMeetings.length > 0 ? (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                          Past Meetings ({historicalMeetings.length})
                        </h4>
                        {historicalMeetings.map((mtg) => {
                          const emp = getEmployeeById(employees, mtg.employeeId);
                          return (
                            <div
                              key={mtg.id}
                              className="rounded-xl border border-border bg-background/50 p-3.5 text-sm"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <MeetingStatusBadge status={mtg.status} />
                                  <span className="font-medium text-foreground">
                                    {mtg.title}
                                  </span>
                                </div>
                                <span className="text-xs text-muted-foreground tabular-nums">
                                  {mtg.meetingDate} · {mtg.meetingTime}
                                </span>
                              </div>
                              {mtg.location ? (
                                <p className="mt-1 text-xs text-muted-foreground">
                                  Location: {mtg.location}
                                </p>
                              ) : null}
                              {mtg.notes ? (
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {mtg.notes}
                                </p>
                              ) : null}
                              <p className="mt-1 text-xs text-muted-foreground">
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
              <LeadActivityFlowchart lead={lead} events={leadTimeline} />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={cancelFollowUpTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setCancelFollowUpTarget(null);
          }
        }}
        variant="danger"
        title="Cancel scheduled follow-up?"
        description={
          cancelFollowUpTarget
            ? `Cancel "${cancelFollowUpTarget.title}" scheduled for ${cancelFollowUpTarget.followUpDate}?`
            : undefined
        }
        confirmLabel="Cancel Follow-up"
        onConfirm={() => {
          if (cancelFollowUpTarget) {
            onCancelFollowUp(cancelFollowUpTarget.id);
            setCancelFollowUpTarget(null);
          }
        }}
      />

      <ConfirmDialog
        open={cancelMeetingTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setCancelMeetingTarget(null);
          }
        }}
        variant="danger"
        title="Cancel scheduled meeting?"
        description={
          cancelMeetingTarget
            ? `Cancel "${cancelMeetingTarget.title}" scheduled for ${cancelMeetingTarget.meetingDate}?`
            : undefined
        }
        confirmLabel="Cancel Meeting"
        onConfirm={() => {
          if (cancelMeetingTarget) {
            onCancelMeeting(cancelMeetingTarget.id);
            setCancelMeetingTarget(null);
          }
        }}
      />
    </>
  );
}
