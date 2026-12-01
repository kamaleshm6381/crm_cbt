"use client";

import Link from "next/link";
import type { Route } from "next";
import {
  ArrowRight,
  ArrowRightLeft,
  Building2,
  CalendarClock,
  ExternalLink,
  FileText,
  History,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  User,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FollowUpStatusBadge } from "@/features/follow-ups/components/FollowUpStatusBadge";
import {
  computeFollowUpStatus,
  type LocalDateTimeClock,
} from "@/features/follow-ups/utils/follow-up.utils";
import {
  CallOutcomeBadge,
  LeadPriorityBadge,
  LeadStatusBadge,
  MeetingStatusBadge,
} from "@/features/leads/components/LeadStatusBadge";
import {
  LEAD_MANAGEMENT_PRIORITIES,
  type LeadManagementPriority,
} from "@/features/leads/types/lead.types";
import { formatDate } from "@/lib/formatters";
import type { PipelineEnrichedOpportunity } from "../types/pipeline.types";
import {
  formatInrCurrency,
  isTerminalStage,
  PIPELINE_STAGE_CONFIG,
} from "../utils/pipeline.utils";
import { PipelineStageBadge } from "./PipelineStageBadge";

const PRIORITY_ITEMS = LEAD_MANAGEMENT_PRIORITIES.map((priority) => ({
  value: priority,
  label: priority,
}));

export interface OpportunityDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly opportunity: PipelineEnrichedOpportunity | null;
  readonly clock: LocalDateTimeClock;
  readonly onChangeStage: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onEditDealValue: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onChangePriority: (
    leadId: string,
    priority: LeadManagementPriority,
  ) => void;
}

export function OpportunityDetailsDrawer({
  open,
  onOpenChange,
  opportunity,
  clock,
  onChangeStage,
  onEditDealValue,
  onChangePriority,
}: OpportunityDetailsDrawerProps) {
  if (!opportunity) {
    return null;
  }

  const isTerminal = isTerminalStage(opportunity.salesStage);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-xl"
      >
        <SheetHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
            <span className="font-mono text-xs font-medium text-muted-foreground">
              {opportunity.opportunityId} · Lead {opportunity.leadId}
            </span>
            <div className="flex items-center gap-1.5">
              <PipelineStageBadge
                stage={opportunity.salesStage}
                showTerminalLock
              />
              <LeadPriorityBadge priority={opportunity.priority} />
            </div>
          </div>

          <SheetTitle className="mt-1 text-lg">
            {opportunity.companyName}
          </SheetTitle>
          <SheetDescription>
            {opportunity.lead.requiredService} · Assigned to{" "}
            {opportunity.assignedEmployeeName}
          </SheetDescription>

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => onChangeStage(opportunity)}
              className="gap-1.5"
            >
              <ArrowRightLeft className="size-3.5" />
              {isTerminal ? "Reopen Opportunity" : "Change Sales Stage"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditDealValue(opportunity)}
              className="gap-1.5"
            >
              <IndianRupee className="size-3.5" />
              Update Deal Value
            </Button>

            <Button
              nativeButton={false}
              variant="outline"
              size="sm"
              render={
                <Link href={`/admin/leads?leadId=${opportunity.leadId}` as Route}>
                  <ExternalLink className="size-3.5" />
                  Open Original Lead
                </Link>
              }
            />
          </div>
        </SheetHeader>

        <div className="space-y-6 py-5 text-sm">
          {/* Customer Details */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Customer Details
            </h3>
            <div className="grid gap-3 rounded-lg border border-border bg-surface-subtle/40 p-3.5 sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <User
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-muted-foreground">Customer Name</p>
                  <p className="font-medium text-foreground">
                    {opportunity.customerName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Building2
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-muted-foreground">Company Name</p>
                  <p className="font-medium text-foreground">
                    {opportunity.companyName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Phone
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="font-medium text-foreground tabular-nums">
                    {opportunity.phoneNumber}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Mail
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="break-all font-medium text-foreground">
                    {opportunity.email ?? "Not provided"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 sm:col-span-2">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="font-medium text-foreground">
                    {opportunity.locationLabel}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Opportunity Details */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Opportunity Details
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Priority:</span>
                <Select
                  items={PRIORITY_ITEMS}
                  value={opportunity.priority}
                  onValueChange={(nextValue) => {
                    if (nextValue) {
                      onChangePriority(
                        opportunity.leadId,
                        nextValue as LeadManagementPriority,
                      );
                    }
                  }}
                >
                  <SelectTrigger className="h-7 w-28 bg-surface text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {PRIORITY_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 rounded-lg border border-border bg-surface-subtle/40 p-3.5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Opportunity ID</p>
                <p className="font-mono font-medium text-foreground">
                  {opportunity.opportunityId}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Current Sales Stage
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <PipelineStageBadge
                    stage={opportunity.salesStage}
                    showTerminalLock
                  />
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Estimated Deal Value (INR)
                </p>
                <p className="font-semibold text-foreground tabular-nums">
                  {formatInrCurrency(opportunity.dealValueInr)}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Weighted Forecast ({opportunity.probabilityPct}%)
                </p>
                <p className="font-semibold text-primary tabular-nums">
                  {formatInrCurrency(opportunity.weightedValueInr)}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Lead Source</p>
                <p className="font-medium text-foreground">
                  {opportunity.leadSource}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Assigned Employee
                </p>
                <p className="font-medium text-foreground">
                  {opportunity.assignedEmployeeName}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Expected Closing Date
                </p>
                <p className="font-medium text-foreground tabular-nums">
                  {formatDate(opportunity.expectedClosingDate, "MMM d, yyyy")}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Lead Call Outcome Status
                </p>
                <div className="mt-0.5">
                  <LeadStatusBadge
                    status={opportunity.callOutcomeStatus}
                    size="sm"
                  />
                </div>
              </div>

              {opportunity.closingNote ? (
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">
                    Forecast / Transition Note
                  </p>
                  <p className="mt-0.5 text-foreground">
                    {opportunity.closingNote}
                  </p>
                </div>
              ) : null}
            </div>
          </section>

          {/* Previous Calls */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <PhoneCall className="size-3.5" aria-hidden="true" />
                Previous Calls ({opportunity.calls.length})
              </h3>
            </div>

            {opportunity.calls.length === 0 ? (
              <EmptyState
                title="No calls recorded"
                description="Calls logged from Lead Management will appear here automatically."
              />
            ) : (
              <div className="space-y-2">
                {opportunity.calls.map((call) => (
                  <div
                    key={call.id}
                    className="rounded-lg border border-border bg-surface p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium text-foreground">
                          {call.id}
                        </span>
                        <CallOutcomeBadge outcome={call.outcome} />
                      </div>
                      <Link
                        href={`/admin/call-history?callId=${call.id}` as Route}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        View Call
                        <ExternalLink className="size-3" />
                      </Link>
                    </div>
                    <p className="mt-1.5 text-muted-foreground">{call.notes}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                      {formatDate(call.calledAt, "MMM d, yyyy · h:mm a")} ·{" "}
                      {call.durationMinutes} min
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Follow-up History */}
          <section className="space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              Follow-up History ({opportunity.followUps.length})
            </h3>

            {opportunity.followUps.length === 0 ? (
              <EmptyState
                title="No follow-ups scheduled"
                description="Follow-ups scheduled for this lead appear here with live overdue status."
              />
            ) : (
              <div className="space-y-2">
                {opportunity.followUps.map((followUp) => {
                  const computedStatus = computeFollowUpStatus(followUp, clock);
                  return (
                    <div
                      key={followUp.id}
                      className="rounded-lg border border-border bg-surface p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-medium text-foreground">
                            {followUp.id}
                          </span>
                          <FollowUpStatusBadge status={computedStatus} />
                        </div>
                        <Link
                          href={
                            `/admin/follow-ups?followUpId=${followUp.id}` as Route
                          }
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          Manage Follow-up
                          <ExternalLink className="size-3" />
                        </Link>
                      </div>
                      <p className="mt-1 font-medium text-foreground">
                        {followUp.title}
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        {followUp.notes}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                        Scheduled:{" "}
                        {formatDate(followUp.followUpDate, "MMM d, yyyy")} at{" "}
                        {followUp.followUpTime}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Meeting History */}
          <section className="space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <Users className="size-3.5" aria-hidden="true" />
              Meeting History ({opportunity.meetings.length})
            </h3>

            {opportunity.meetings.length === 0 ? (
              <EmptyState
                title="No meetings scheduled"
                description="Product demos and discovery meetings for this lead will appear here."
              />
            ) : (
              <div className="space-y-2">
                {opportunity.meetings.map((meeting) => (
                  <div
                    key={meeting.id}
                    className="rounded-lg border border-border bg-surface p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-medium text-foreground">
                        {meeting.id} · {meeting.title}
                      </span>
                      <MeetingStatusBadge status={meeting.status} />
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {meeting.location} · {meeting.notes}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                      {formatDate(meeting.meetingDate, "MMM d, yyyy")} at{" "}
                      {meeting.meetingTime}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Proposal History */}
          <section className="space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <FileText className="size-3.5" aria-hidden="true" />
              Proposal & Quotation History ({opportunity.proposals.length})
            </h3>

            {opportunity.proposals.length === 0 ? (
              <EmptyState
                title="No proposals issued yet"
                description="Commercial quotations associated with this lead will appear here."
              />
            ) : (
              <div className="space-y-2">
                {opportunity.proposals.map((proposal) => (
                  <div
                    key={proposal.id}
                    className="rounded-lg border border-border bg-surface p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-medium text-foreground">
                        {proposal.quoteNumber}
                      </span>
                      <Badge variant="outline">{proposal.status}</Badge>
                    </div>
                    <p className="mt-1 font-medium text-foreground">
                      {proposal.title}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatInrCurrency(proposal.amountInr)}
                      </span>
                      <span>
                        Valid until {formatDate(proposal.validUntil, "MMM d, yyyy")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Stage Transition History */}
          <section className="space-y-2.5">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <History className="size-3.5" aria-hidden="true" />
              Stage Transition History ({opportunity.stageHistory.length})
            </h3>

            {opportunity.stageHistory.length === 0 ? (
              <EmptyState
                title="No stage transitions logged yet"
                description="Moving this opportunity between Kanban stages or via Update Stage logs an audit trail here."
              />
            ) : (
              <div className="space-y-2">
                {opportunity.stageHistory.map((evt) => (
                  <div
                    key={evt.id}
                    className="rounded-lg border border-border bg-surface p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="text-[11px]">
                          {PIPELINE_STAGE_CONFIG[evt.fromStage].label}
                        </Badge>
                        <ArrowRight className="size-3 text-muted-foreground" />
                        <PipelineStageBadge stage={evt.toStage} size="sm" />
                        {evt.isReopen ? (
                          <Badge variant="outline" className="text-[10px]">
                            Admin Reopen
                          </Badge>
                        ) : null}
                      </div>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatDate(evt.changedAt, "MMM d, h:mm a")}
                      </span>
                    </div>
                    {evt.note ? (
                      <p className="mt-1.5 text-muted-foreground">{evt.note}</p>
                    ) : null}
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Updated by {evt.changedBy}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}