"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  History,
  Mail,
  MapPin,
  Pencil,
  Phone,
  PhoneCall,
  User,
  XCircle,
} from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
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
import { CallOutcomeBadge } from "@/features/calls/components/CallOutcomeBadge";
import { LeadActivityFlowchart } from "@/features/leads/components/LeadActivityFlowchart";
import type { LeadTimelineEvent } from "@/features/leads/types/lead.types";
import { formatDate } from "@/lib/formatters";
import {
  FOLLOW_UP_PRIORITIES,
  type FollowUpEnrichedRow,
  type FollowUpPriority,
} from "../types/follow-up.types";
import { FollowUpPriorityBadge } from "./FollowUpPriorityBadge";
import { FollowUpStatusBadge } from "./FollowUpStatusBadge";

const PRIORITY_SELECT_ITEMS = FOLLOW_UP_PRIORITIES.map((p) => ({
  label: p === "HIGH" ? "High" : p === "MEDIUM" ? "Medium" : "Low",
  value: p,
}));

export interface FollowUpDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly row: FollowUpEnrichedRow | null;
  readonly onEdit: (row: FollowUpEnrichedRow) => void;
  readonly onReschedule: (row: FollowUpEnrichedRow) => void;
  readonly onComplete: (followUpId: string) => void;
  readonly onCancel: (followUpId: string) => void;
  readonly onUpdatePriority: (
    followUpId: string,
    priority: FollowUpPriority,
  ) => void;
  readonly onLogCall: (row: FollowUpEnrichedRow) => void;
  readonly timeline?: readonly LeadTimelineEvent[];
}

export function FollowUpDetailsDrawer({
  open,
  onOpenChange,
  row,
  onEdit,
  onReschedule,
  onComplete,
  onCancel,
  onUpdatePriority,
  onLogCall,
  timeline = [],
}: FollowUpDetailsDrawerProps) {
  const [confirmAction, setConfirmAction] = useState<
    "complete" | "cancel" | null
  >(null);

  if (!row) {
    return null;
  }

  const {
    followUp,
    lead,
    customerName,
    companyName,
    phoneNumber,
    customerEmail,
    locationLabel,
    employeeName,
    employeeRole,
    priority,
    computedStatus,
    previousCall,
    previousCallDateLabel,
    previousCallOutcome,
    previousCallNotes,
    previousFollowUpsForLead,
    history,
  } = row;

  const isActionable =
    computedStatus === "PENDING" || computedStatus === "OVERDUE";

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 border-l border-border bg-surface p-0 sm:max-w-2xl"
        >
          <SheetHeader className="border-b border-border bg-background/60 px-6 py-5 pr-12">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-muted-foreground">
                {followUp.id}
              </span>
              <FollowUpStatusBadge status={computedStatus} size="md" />
              <FollowUpPriorityBadge priority={priority} size="md" />
            </div>

            <SheetTitle className="mt-1 font-heading text-xl font-semibold text-foreground">
              {followUp.title}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              {companyName} · {customerName} · Scheduled{" "}
              {formatDate(followUp.followUpDate, "MMM d, yyyy")} at{" "}
              {followUp.followUpTime}
            </SheetDescription>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => onEdit(row)}
                className="h-8 gap-1.5"
              >
                <Pencil className="size-3.5" />
                <span>Edit Follow-up</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onReschedule(row)}
                className="h-8 gap-1.5 bg-surface"
              >
                <CalendarClock className="size-3.5" />
                <span>Reschedule</span>
              </Button>

              {isActionable ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmAction("complete")}
                    className="h-8 gap-1.5 border-success/40 bg-success/10 text-success hover:bg-success/15"
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>Mark Completed</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmAction("cancel")}
                    className="h-8 gap-1.5 border-danger/35 bg-danger/5 text-danger hover:bg-danger/10"
                  >
                    <XCircle className="size-3.5" />
                    <span>Cancel</span>
                  </Button>
                </>
              ) : null}

              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link href={`/admin/leads?leadId=${followUp.leadId}`} />
                }
                className="h-8 gap-1.5 bg-surface"
              >
                <ExternalLink className="size-3.5" />
                <span>Open Lead Details</span>
              </Button>
            </div>
          </SheetHeader>

          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            <section className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Customer Details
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
                Follow-up Details
              </h3>
              <div className="grid gap-3 rounded-xl border border-border bg-background/50 p-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground">
                    Follow-up ID
                  </p>
                  <p className="font-mono text-sm font-medium text-foreground">
                    {followUp.id}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground">
                    Scheduled Date & Time
                  </p>
                  <p className="text-sm font-medium text-foreground tabular-nums">
                    {formatDate(followUp.followUpDate, "MMM d, yyyy")} at{" "}
                    {followUp.followUpTime}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground">
                    Assigned Employee
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    {employeeName}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({employeeRole})
                    </span>
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground">Priority</p>
                  <Select
                    items={PRIORITY_SELECT_ITEMS}
                    value={priority}
                    onValueChange={(value) => {
                      if (value) {
                        onUpdatePriority(
                          followUp.id,
                          value as FollowUpPriority,
                        );
                      }
                    }}
                  >
                    <SelectTrigger className="h-8 w-36 bg-surface text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="start">
                      {PRIORITY_SELECT_ITEMS.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground">Status</p>
                  <div>
                    <FollowUpStatusBadge status={computedStatus} size="md" />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground">
                    Original Created Timestamp
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatDate(followUp.createdAt, "MMM d, yyyy · h:mm a")}
                  </p>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <p className="text-[11px] text-muted-foreground">Reason</p>
                  <p className="text-sm font-medium text-foreground">
                    {followUp.title}
                  </p>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <p className="text-[11px] text-muted-foreground">Notes</p>
                  <p className="rounded-lg border border-border/70 bg-surface p-3 text-xs leading-relaxed text-foreground">
                    {followUp.notes || "No additional notes recorded."}
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Previous Activity & Call Context
                </h3>
                {lead ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onLogCall(row)}
                    className="h-7 gap-1.5 bg-surface text-xs"
                  >
                    <PhoneCall className="size-3" />
                    <span>Log Follow-up Call</span>
                  </Button>
                ) : null}
              </div>

              <div className="space-y-3 rounded-xl border border-border bg-background/50 p-4">
                {previousCall ? (
                  <div className="space-y-2 rounded-lg border border-border bg-surface p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {previousCall.id}
                      </span>
                      {previousCallOutcome ? (
                        <CallOutcomeBadge outcome={previousCallOutcome} />
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Previous call date: {previousCallDateLabel}
                    </p>
                    {previousCallNotes ? (
                      <p className="text-xs leading-relaxed text-foreground">
                        {previousCallNotes}
                      </p>
                    ) : null}
                    <div>
                      <Button
                        size="sm"
                        variant="outline"
                        nativeButton={false}
                        render={
                          <Link
                            href={`/admin/call-history?callId=${previousCall.id}`}
                          />
                        }
                        className="h-7 gap-1.5 bg-surface-subtle text-xs"
                      >
                        <ExternalLink className="size-3" />
                        <span>View Call Record ({previousCall.id})</span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    compact
                    icon={<PhoneCall className="size-4" />}
                    title="No previous call linked"
                    description="Log a call from this view or Lead Management to record call outcomes."
                  />
                )}

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-foreground">
                      Follow-up Change History
                    </p>
                    <Badge variant="secondary" className="text-[10px]">
                      {history.length} event{history.length === 1 ? "" : "s"}
                    </Badge>
                  </div>
                  <div className="space-y-1.5">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-border/60 bg-surface px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            {item.action} · {item.summary}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            By {item.actorName}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                          {formatDate(item.timestamp, "MMM d · h:mm a")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <History className="size-3.5 text-muted-foreground" />
                      Other Follow-ups for {followUp.leadId}
                    </p>
                    <Badge variant="secondary" className="text-[10px]">
                      {previousFollowUpsForLead.length}
                    </Badge>
                  </div>
                  {previousFollowUpsForLead.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No other follow-ups recorded for this lead.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {previousFollowUpsForLead.map((other) => (
                        <div
                          key={other.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-surface px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {other.id} · {other.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                              {formatDate(other.followUpDate, "MMM d, yyyy")} at{" "}
                              {other.followUpTime}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-[10px]">
                            {other.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Lead Action Flow Chart
              </h3>
              <LeadActivityFlowchart
                lead={lead}
                events={timeline.filter(
                  (item) => item.leadId === followUp.leadId,
                )}
              />
            </section>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setConfirmAction(null);
          }
        }}
        variant={confirmAction === "cancel" ? "danger" : "default"}
        title={
          confirmAction === "complete"
            ? `Mark ${followUp.id} completed?`
            : `Cancel ${followUp.id}?`
        }
        description={
          confirmAction === "complete"
            ? `Marks "${followUp.title}" completed without changing ${companyName}'s current lead status.`
            : `Marks "${followUp.title}" cancelled while preserving its record.`
        }
        confirmLabel={
          confirmAction === "complete" ? "Mark Completed" : "Cancel Follow-up"
        }
        onConfirm={() => {
          if (confirmAction === "complete") {
            onComplete(followUp.id);
          } else if (confirmAction === "cancel") {
            onCancel(followUp.id);
          }
          setConfirmAction(null);
        }}
      />
    </>
  );
}

