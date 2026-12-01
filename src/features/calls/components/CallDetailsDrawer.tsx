"use client";

import Link from "next/link";
import {
  Building2,
  CalendarCheck2,
  CalendarClock,
  ExternalLink,
  History,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  User,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDate } from "@/lib/formatters";
import type { CallHistoryEnrichedRow } from "../types/call-history.types";
import { CallDurationDisplay } from "./CallDurationDisplay";
import {
  CallFollowUpStatusBadge,
  CallMeetingStatusBadge,
  CallOutcomeBadge,
} from "./CallOutcomeBadge";
import { LeadActivityFlowchart } from "@/features/leads/components/LeadActivityFlowchart";
import type { LeadTimelineEvent } from "@/features/leads/types/lead.types";

export interface CallDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly row: CallHistoryEnrichedRow | null;
  readonly allEnrichedCalls: readonly CallHistoryEnrichedRow[];
  readonly timeline?: readonly LeadTimelineEvent[];
  readonly onSelectCall: (callId: string) => void;
  readonly onLogCall?: (row: CallHistoryEnrichedRow) => void;
}

export function CallDetailsDrawer({
  open,
  onOpenChange,
  row,
  allEnrichedCalls,
  timeline = [],
  onSelectCall,
  onLogCall,
}: CallDetailsDrawerProps) {
  if (!row) {
    return null;
  }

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

  const isLatestCallForLead = latestLeadCallId === call.id;
  const enrichedById = new Map(
    allEnrichedCalls.map((item) => [item.call.id, item]),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-border bg-surface p-0 sm:max-w-2xl"
      >
        <SheetHeader className="border-b border-border bg-background/60 px-6 py-5 pr-12">
          <div className="flex flex-wrap items-center gap-2">
            {call.id.startsWith("QUEUE-") ? (
              <Badge
                variant="outline"
                className="border-primary/30 bg-primary/10 text-primary text-[11px] font-semibold"
              >
                NEW LEAD QUEUED
              </Badge>
            ) : (
              <span className="font-mono text-xs font-semibold text-muted-foreground">
                {call.id}
              </span>
            )}
            <CallOutcomeBadge outcome={call.outcome} size="md" />
            {isLatestCallForLead && !call.id.startsWith("QUEUE-") ? (
              <Badge variant="secondary" className="text-[11px] font-medium">
                Latest Call for Lead
              </Badge>
            ) : null}
          </div>

          <SheetTitle className="mt-1 font-heading text-xl font-semibold text-foreground">
            {companyName}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            {customerName} · {callDateLabel} at {callTimeLabel}
          </SheetDescription>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {onLogCall ? (
              <Button
                type="button"
                size="sm"
                className="h-8 gap-1.5 shadow-xs"
                onClick={() => onLogCall(row)}
              >
                <PhoneCall className="size-3.5" />
                <span>Log Call / Change Status</span>
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={
                <Link href={`/admin/leads?leadId=${call.leadId}`} />
              }
              className="h-8 gap-1.5 bg-surface"
            >
              <ExternalLink className="size-3.5" />
              <span>Open Lead Details ({call.leadId})</span>
            </Button>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Customer Information
            </h3>
            <div className="grid gap-3 rounded-xl border border-border bg-background/50 p-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">
                  Customer Name
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <User className="size-3.5 text-muted-foreground" />
                  {customerName}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">
                  Company Name
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <Building2 className="size-3.5 text-muted-foreground" />
                  {companyName}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">
                  Phone Number
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm text-foreground tabular-nums">
                  <Phone className="size-3.5 text-muted-foreground" />
                  {phoneNumber}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">Email</p>
                <p className="inline-flex items-center gap-1.5 text-sm text-foreground">
                  <Mail className="size-3.5 text-muted-foreground" />
                  {customerEmail}
                </p>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <p className="text-[11px] text-muted-foreground">Location</p>
                <p className="inline-flex items-center gap-1.5 text-sm text-foreground">
                  <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
                  <span>
                    {locationLabel}
                    {lead?.fullAddress ? ` — ${lead.fullAddress}` : ""}
                  </span>
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Call Information
            </h3>
            <div className="grid gap-3 rounded-xl border border-border bg-background/50 p-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">Call ID</p>
                <p className="font-mono text-sm font-medium text-foreground">
                  {call.id}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">
                  Call Date & Time
                </p>
                <p className="text-sm text-foreground tabular-nums">
                  {callDateLabel} · {callTimeLabel}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">
                  Employee Name
                </p>
                <p className="text-sm font-medium text-foreground">
                  {employeeName}
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                    ({employeeRole}
                    {!employeeActive ? " · Inactive" : ""})
                  </span>
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] text-muted-foreground">
                  Call Duration
                </p>
                {call.id.startsWith("QUEUE-") ? (
                  <p className="text-xs text-muted-foreground italic">
                    Pending initial call
                  </p>
                ) : (
                  <CallDurationDisplay minutes={call.durationMinutes} />
                )}
              </div>
              <div className="space-y-1 sm:col-span-2">
                <p className="text-[11px] text-muted-foreground">
                  Call Outcome Transition
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <CallOutcomeBadge outcome={call.previousStatus} />
                  <span className="text-muted-foreground">→</span>
                  <CallOutcomeBadge outcome={call.outcome} showLabel />
                </div>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <p className="text-[11px] text-muted-foreground">Call Notes</p>
                <p className="rounded-lg border border-border/70 bg-surface p-3 text-sm leading-relaxed text-foreground">
                  {call.notes}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Related Information
            </h3>

            <div className="space-y-3 rounded-xl border border-border bg-background/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-[11px] text-muted-foreground">
                    Associated Lead & Current Lead Status
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-foreground">
                      {call.leadId}
                    </span>
                    {lead ? (
                      <>
                        <CallOutcomeBadge outcome={lead.status} showLabel />
                        <Badge variant="outline" className="text-[11px]">
                          {lead.source}
                        </Badge>
                      </>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onLogCall ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 text-xs font-medium hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                      onClick={() => onLogCall(row)}
                    >
                      <PhoneCall className="size-3.5 text-primary" />
                      <span>Log Call & Change Status</span>
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link href={`/admin/leads?leadId=${call.leadId}`} />
                    }
                    className="h-8 gap-1.5 bg-surface text-xs"
                  >
                    <span>View Lead</span>
                    <ExternalLink className="size-3.5" />
                  </Button>
                </div>
              </div>

              {linkedFollowUp ? (
                <div className="rounded-lg border border-border bg-surface p-3 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <CalendarClock className="size-3.5 text-amber-600" />
                      Follow-up Record · {linkedFollowUp.id}
                    </span>
                    {followUpStatus ? (
                      <CallFollowUpStatusBadge status={followUpStatus} />
                    ) : null}
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {linkedFollowUp.title}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Scheduled for{" "}
                    {formatDate(linkedFollowUp.followUpDate, "MMM d, yyyy")} at{" "}
                    {linkedFollowUp.followUpTime}
                  </p>
                  {linkedFollowUp.notes ? (
                    <p className="text-xs text-muted-foreground">
                      {linkedFollowUp.notes}
                    </p>
                  ) : null}
                  <div>
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={
                        <Link
                          href={`/admin/follow-ups?followUpId=${linkedFollowUp.id}`}
                        />
                      }
                      className="h-7 gap-1.5 bg-surface-subtle text-xs"
                    >
                      <ExternalLink className="size-3" />
                      <span>Open Follow-up ({linkedFollowUp.id})</span>
                    </Button>
                  </div>
                </div>
              ) : null}

              {linkedMeeting ? (
                <div className="rounded-lg border border-border bg-surface p-3 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <CalendarCheck2 className="size-3.5 text-primary" />
                      Meeting Record · {linkedMeeting.id}
                    </span>
                    <CallMeetingStatusBadge status={linkedMeeting.status} />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {linkedMeeting.title}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Scheduled for{" "}
                    {formatDate(linkedMeeting.meetingDate, "MMM d, yyyy")} at{" "}
                    {linkedMeeting.meetingTime}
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
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Previous Call History for {call.leadId}
              </h3>
              <Badge variant="secondary" className="text-[11px] tabular-nums">
                {previousCallsForLead.length} other call
                {previousCallsForLead.length === 1 ? "" : "s"}
              </Badge>
            </div>

            {previousCallsForLead.length === 0 ? (
              <EmptyState
                compact
                icon={<History className="size-4" />}
                title="First call logged for this lead"
                description="No prior calls were logged before or after this record."
              />
            ) : (
              <div className="space-y-2">
                {previousCallsForLead.map((prevCall) => {
                  const enrichedPrev = enrichedById.get(prevCall.id);
                  return (
                    <button
                      key={prevCall.id}
                      type="button"
                      onClick={() => onSelectCall(prevCall.id)}
                      className="flex w-full items-start gap-3 rounded-xl border border-border bg-background/50 p-3 text-left transition-colors hover:border-primary/40 hover:bg-surface-subtle"
                    >
                      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground">
                        <PhoneCall className="size-3.5" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {prevCall.id}
                          </span>
                          <CallOutcomeBadge outcome={prevCall.outcome} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {enrichedPrev?.employeeName ?? prevCall.employeeId} ·{" "}
                          {formatDate(prevCall.calledAt, "MMM d, yyyy · h:mm a")}{" "}
                          · {prevCall.durationMinutes}m
                        </p>
                        <p className="line-clamp-2 text-xs text-foreground/90">
                          {prevCall.notes}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Lead Action Flow Chart
            </h3>
            <LeadActivityFlowchart
              lead={lead}
              events={timeline.filter((item) => item.leadId === call.leadId)}
            />
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

