"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CalendarClock,
  Clock,
  ExternalLink,
  History,
  Mail,
  MapPin,
  PhoneCall,
  User,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LeadActivityFlowchart } from "@/features/leads/components/LeadActivityFlowchart";
import type { LeadTimelineEvent } from "@/features/leads/types/lead.types";
import { formatDate } from "@/lib/formatters";
import type { CallHistoryEnrichedRow } from "../types/call-history.types";
import { CallDurationDisplay } from "./CallDurationDisplay";
import {
  CallFollowUpStatusBadge,
  CallMeetingStatusBadge,
  CallOutcomeBadge,
} from "./CallOutcomeBadge";

type CallTab = "overview" | "previous-calls" | "timeline";

export interface CallDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly row: CallHistoryEnrichedRow | null;
  readonly allEnrichedCalls: readonly CallHistoryEnrichedRow[];
  readonly timeline?: readonly LeadTimelineEvent[];
  readonly onSelectCall: (callId: string) => void;
  readonly onEditLead?: (row: CallHistoryEnrichedRow) => void;
  readonly onLogCall?: (row: CallHistoryEnrichedRow) => void;
  readonly onChangeStatus?: (row: CallHistoryEnrichedRow) => void;
  readonly onAssignEmployee?: (row: CallHistoryEnrichedRow) => void;
}

function CallDetailsDialogBody({
  row,
  allEnrichedCalls,
  timeline = [],
  onSelectCall,
  onEditLead,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
}: {
  readonly row: CallHistoryEnrichedRow;
  readonly allEnrichedCalls: readonly CallHistoryEnrichedRow[];
  readonly timeline?: readonly LeadTimelineEvent[];
  readonly onSelectCall: (callId: string) => void;
  readonly onEditLead?: (row: CallHistoryEnrichedRow) => void;
  readonly onLogCall?: (row: CallHistoryEnrichedRow) => void;
  readonly onChangeStatus?: (row: CallHistoryEnrichedRow) => void;
  readonly onAssignEmployee?: (row: CallHistoryEnrichedRow) => void;
}) {
  const [activeTab, setActiveTab] = useState<CallTab>("overview");

  const {
    call,
    lead,
    customerName,
    companyName,
    phoneNumber,
    customerEmail,
    locationLabel,
    employeeName,
    employeeRole,
    employeeActive,
    callDateLabel,
    callTimeLabel,
    linkedFollowUp,
    followUpStatus,
    linkedMeeting,
    previousCallsForLead,
    latestLeadCallId,
  } = row;

  const isQueueItem = call.id.startsWith("QUEUE-");
  const isLatestCallForLead = latestLeadCallId === call.id;
  const enrichedById = new Map(
    allEnrichedCalls.map((item) => [item.call.id, item]),
  );
  const leadTimeline = timeline.filter((item) => item.leadId === call.leadId);

  const tabs: ReadonlyArray<EntityTabItem<CallTab>> = [
    {
      id: "overview",
      label: "Call Overview",
      icon: <PhoneCall className="size-3.5" aria-hidden="true" />,
    },
    {
      id: "previous-calls",
      label: "Call History",
      icon: <History className="size-3.5" aria-hidden="true" />,
      count: previousCallsForLead.length,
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
        avatarSeed={call.leadId}
        avatarText={companyName}
        badges={
          <>
            {isQueueItem ? (
              <StatusBadge tone="info" size="sm">
                NEW LEAD QUEUED
              </StatusBadge>
            ) : (
              <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                {call.id}
              </span>
            )}
            <CallOutcomeBadge outcome={call.outcome} size="md" />
            {isLatestCallForLead && !isQueueItem ? (
              <StatusBadge tone="success" size="sm">
                Latest Call for Lead
              </StatusBadge>
            ) : null}
            {lead?.source ? (
              <Badge
                variant="outline"
                className="rounded-full bg-surface text-[11px] font-normal text-muted-foreground"
              >
                {lead.source}
              </Badge>
            ) : null}
          </>
        }
        title={companyName}
        subtitle={
          <>
            <span>{customerName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {callDateLabel} at {callTimeLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3 text-muted-foreground/80" />
              {locationLabel}
            </span>
          </>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link href={`/admin/leads?leadId=${call.leadId}`} />}
              className="h-9 gap-1.5 rounded-xl bg-surface"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span>Lead · {call.leadId}</span>
            </Button>
            <EntityDetailsActionMenu
              label={`${call.id} Actions`}
              onEdit={onEditLead ? () => onEditLead(row) : undefined}
              onLogCall={onLogCall ? () => onLogCall(row) : undefined}
              onChangeStatus={
                onChangeStatus ? () => onChangeStatus(row) : undefined
              }
              onAssignEmployee={
                onAssignEmployee ? () => onAssignEmployee(row) : undefined
              }
            />
          </div>
        }
      />

      <EntityDetailsTabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        ariaLabel="Call details tabs"
      />

      <EntityDetailsBody>
        {activeTab === "overview" ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-card">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Lead Reference
                </p>
                <p className="mt-1 font-mono text-base font-semibold text-primary">
                  {call.leadId}
                </p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-card">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Call Duration
                </p>
                <div className="mt-1 text-base font-semibold text-foreground">
                  {isQueueItem ? (
                    <span className="text-xs font-normal text-muted-foreground italic">
                      Pending first call
                    </span>
                  ) : (
                    <CallDurationDisplay minutes={call.durationMinutes} />
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("previous-calls")}
                className="rounded-2xl border border-border/80 bg-card p-3.5 text-left shadow-card transition-all hover:border-primary/40 hover:shadow-elevated"
              >
                <p className="text-[11px] font-medium text-muted-foreground">
                  Other Calls
                </p>
                <p className="mt-1 font-heading text-xl font-semibold text-foreground tabular-nums">
                  {previousCallsForLead.length}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("timeline")}
                className="rounded-2xl border border-primary/25 bg-primary/[0.04] p-3.5 text-left shadow-card transition-all hover:border-primary/50 hover:bg-primary/[0.08]"
              >
                <p className="text-[11px] font-medium text-primary">
                  Action Flow
                </p>
                <p className="mt-1 font-heading text-xl font-semibold text-foreground tabular-nums">
                  {leadTimeline.length}
                </p>
              </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <EntitySectionCard
                  title="Customer & Contact Details"
                  icon={<User className="size-3.5" aria-hidden="true" />}
                >
                  <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    <EntityDetailField
                      label="Customer Name"
                      value={customerName}
                    />
                    <EntityDetailField
                      label="Company Name"
                      value={
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="size-3.5 text-primary" />
                          <span>{companyName}</span>
                        </span>
                      }
                    />
                    <EntityDetailField
                      label="Phone Number"
                      value={<CopyablePhoneLink phone={phoneNumber} />}
                    />
                    <EntityDetailField
                      label="Email"
                      value={
                        <span className="inline-flex items-center gap-1.5 text-xs font-normal text-foreground">
                          <Mail className="size-3.5 text-muted-foreground" />
                          <span>{customerEmail}</span>
                        </span>
                      }
                    />
                    <EntityDetailField
                      label="Location & Address"
                      className="sm:col-span-2"
                      value={
                        <span className="inline-flex items-start gap-1.5 text-xs font-normal text-foreground">
                          <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span>
                            {locationLabel}
                            {lead?.fullAddress ? ` — ${lead.fullAddress}` : ""}
                          </span>
                        </span>
                      }
                    />
                  </dl>
                </EntitySectionCard>

                <EntitySectionCard
                  title="Call Record & Notes"
                  icon={<Clock className="size-3.5" aria-hidden="true" />}
                >
                  <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    <EntityDetailField
                      label="Call ID"
                      value={
                        <span className="font-mono text-sm">{call.id}</span>
                      }
                    />
                    <EntityDetailField
                      label="Date & Time"
                      value={
                        <span className="tabular-nums">
                          {callDateLabel} · {callTimeLabel}
                        </span>
                      }
                    />
                    <EntityDetailField
                      label="Handled By"
                      value={
                        <span>
                          {employeeName}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            ({employeeRole}
                            {!employeeActive ? " · Inactive" : ""})
                          </span>
                        </span>
                      }
                    />
                    <EntityDetailField
                      label="Duration"
                      value={
                        isQueueItem ? (
                          <span className="text-xs font-normal text-muted-foreground italic">
                            Pending initial call
                          </span>
                        ) : (
                          <CallDurationDisplay minutes={call.durationMinutes} />
                        )
                      }
                    />
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Call Outcome Transition
                      </dt>
                      <dd className="mt-1.5 flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-background/70 px-3 py-2 text-xs">
                        <CallOutcomeBadge outcome={call.previousStatus} />
                        <ArrowRight className="size-3 text-muted-foreground" />
                        <CallOutcomeBadge outcome={call.outcome} showLabel />
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Call Notes
                      </dt>
                      <dd className="mt-1.5 rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5 text-xs leading-relaxed font-normal text-foreground">
                        {call.notes}
                      </dd>
                    </div>
                  </dl>
                </EntitySectionCard>
              </div>

              <div className="space-y-5 lg:col-span-5">
                <EntitySectionCard
                  title="Lead & Linked Actions"
                  icon={<ExternalLink className="size-3.5" aria-hidden="true" />}
                >
                  <div className="space-y-3.5">
                    <div className="rounded-xl border border-border/70 bg-background/70 p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Current Lead Pipeline Stage
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {call.leadId}
                        </span>
                        {lead ? (
                          <CallOutcomeBadge outcome={lead.status} showLabel />
                        ) : null}
                      </div>
                    </div>

                    {linkedFollowUp ? (
                      <div className="space-y-2 rounded-xl border border-warning/35 bg-warning/5 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <CalendarClock className="size-3.5 text-amber-600" />
                            Follow-up · {linkedFollowUp.id}
                          </span>
                          {followUpStatus ? (
                            <CallFollowUpStatusBadge status={followUpStatus} />
                          ) : null}
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {linkedFollowUp.title}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {formatDate(linkedFollowUp.followUpDate, "MMM d, yyyy")}{" "}
                          at {linkedFollowUp.followUpTime}
                        </p>
                        {linkedFollowUp.notes ? (
                          <p className="text-xs text-muted-foreground">
                            {linkedFollowUp.notes}
                          </p>
                        ) : null}
                        <Button
                          size="sm"
                          variant="outline"
                          nativeButton={false}
                          render={
                            <Link
                              href={`/admin/follow-ups?followUpId=${linkedFollowUp.id}`}
                            />
                          }
                          className="h-7 gap-1.5 rounded-lg bg-surface text-xs"
                        >
                          <ExternalLink className="size-3" />
                          <span>Open Follow-up</span>
                        </Button>
                      </div>
                    ) : null}

                    {linkedMeeting ? (
                      <div className="space-y-2 rounded-xl border border-primary/25 bg-accent/30 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <CalendarCheck2 className="size-3.5 text-primary" />
                            Meeting · {linkedMeeting.id}
                          </span>
                          <CallMeetingStatusBadge status={linkedMeeting.status} />
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {linkedMeeting.title}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {formatDate(linkedMeeting.meetingDate, "MMM d, yyyy")}{" "}
                          at {linkedMeeting.meetingTime}
                          {linkedMeeting.location
                            ? ` · ${linkedMeeting.location}`
                            : ""}
                        </p>
                        {linkedMeeting.notes ? (
                          <p className="text-xs text-muted-foreground">
                            {linkedMeeting.notes}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    {!linkedFollowUp && !linkedMeeting ? (
                      <p className="rounded-xl border border-dashed border-border bg-background/50 px-3 py-2.5 text-xs text-muted-foreground">
                        No follow-up or meeting directly linked to this call
                        record.
                      </p>
                    ) : null}
                  </div>
                </EntitySectionCard>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === "previous-calls" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-card">
              <p className="text-xs text-muted-foreground">
                Previous and subsequent calls logged for{" "}
                <strong className="font-mono text-foreground">
                  {call.leadId}
                </strong>
                . Select any record to inspect it.
              </p>
              <Badge variant="secondary" className="text-[11px] tabular-nums">
                {previousCallsForLead.length} record
                {previousCallsForLead.length === 1 ? "" : "s"}
              </Badge>
            </div>

            {previousCallsForLead.length === 0 ? (
              <EmptyState
                compact
                icon={<History className="size-4" />}
                title="First call logged for this lead"
                description="No prior or subsequent calls were recorded for this lead."
              />
            ) : (
              <div className="space-y-3">
                {previousCallsForLead.map((prevCall) => {
                  const enrichedPrev = enrichedById.get(prevCall.id);
                  return (
                    <button
                      key={prevCall.id}
                      type="button"
                      onClick={() => onSelectCall(prevCall.id)}
                      className="flex w-full items-start gap-3.5 rounded-2xl border border-border/80 bg-card p-4 text-left shadow-card transition-all hover:border-primary/40 hover:shadow-elevated"
                    >
                      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <PhoneCall className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {prevCall.id}
                          </span>
                          <CallOutcomeBadge outcome={prevCall.outcome} />
                        </div>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {enrichedPrev?.employeeName ?? prevCall.employeeId} ·{" "}
                          {formatDate(prevCall.calledAt, "MMM d, yyyy · h:mm a")}{" "}
                          · {prevCall.durationMinutes}m
                        </p>
                        <p className="line-clamp-2 text-xs leading-relaxed text-foreground">
                          {prevCall.notes}
                        </p>
                      </div>
                    </button>
                  );
                })}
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

export function CallDetailsDrawer({
  open,
  onOpenChange,
  row,
  allEnrichedCalls,
  timeline,
  onSelectCall,
  onEditLead,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
}: CallDetailsDrawerProps) {
  return (
    <EntityDetailsDialog
      open={open && row !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onOpenChange(false);
        }
      }}
    >
      {row ? (
        <CallDetailsDialogBody
          key={row.call.id}
          row={row}
          allEnrichedCalls={allEnrichedCalls}
          timeline={timeline}
          onSelectCall={onSelectCall}
          onEditLead={onEditLead}
          onLogCall={onLogCall}
          onChangeStatus={onChangeStatus}
          onAssignEmployee={onAssignEmployee}
        />
      ) : null}
    </EntityDetailsDialog>
  );
}
