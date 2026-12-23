"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  CalendarClock,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CallOutcomeBadge } from "@/features/calls/components/CallOutcomeBadge";
import { LeadActivityFlowchart } from "@/features/leads/components/LeadActivityFlowchart";
import type { LeadTimelineEvent } from "@/features/leads/types/lead.types";
import { formatDate } from "@/lib/formatters";
import type {
  FollowUpEnrichedRow,
  FollowUpPriority,
} from "../types/follow-up.types";
import { FollowUpPriorityBadge } from "./FollowUpPriorityBadge";
import { FollowUpStatusBadge } from "./FollowUpStatusBadge";

type FollowUpTab = "overview" | "history" | "timeline";

export interface FollowUpDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly row: FollowUpEnrichedRow | null;
  readonly onEdit?: (row: FollowUpEnrichedRow) => void;
  readonly onReschedule?: (row: FollowUpEnrichedRow) => void;
  readonly onComplete?: (followUpId: string) => void;
  readonly onCancel?: (followUpId: string) => void;
  readonly onUpdatePriority?: (
    followUpId: string,
    priority: FollowUpPriority,
  ) => void;
  readonly onLogCall?: (row: FollowUpEnrichedRow) => void;
  readonly onChangeStatus?: (row: FollowUpEnrichedRow) => void;
  readonly onAssignEmployee?: (row: FollowUpEnrichedRow) => void;
  readonly timeline?: readonly LeadTimelineEvent[];
}

function FollowUpDetailsDialogBody({
  row,
  timeline = [],
  onEdit,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
}: {
  readonly row: FollowUpEnrichedRow;
  readonly timeline?: readonly LeadTimelineEvent[];
  readonly onEdit?: (row: FollowUpEnrichedRow) => void;
  readonly onLogCall?: (row: FollowUpEnrichedRow) => void;
  readonly onChangeStatus?: (row: FollowUpEnrichedRow) => void;
  readonly onAssignEmployee?: (row: FollowUpEnrichedRow) => void;
}) {
  const [activeTab, setActiveTab] = useState<FollowUpTab>("overview");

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

  const leadTimeline = timeline.filter(
    (item) => item.leadId === followUp.leadId,
  );

  const tabs: ReadonlyArray<EntityTabItem<FollowUpTab>> = [
    {
      id: "overview",
      label: "Follow-up Overview",
      icon: <CalendarClock className="size-3.5" aria-hidden="true" />,
    },
    {
      id: "history",
      label: "Change History",
      icon: <History className="size-3.5" aria-hidden="true" />,
      count: history.length + previousFollowUpsForLead.length,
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
        avatarSeed={followUp.id}
        avatarText={companyName}
        badges={
          <>
            <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
              {followUp.id}
            </span>
            <FollowUpStatusBadge status={computedStatus} size="md" />
            <FollowUpPriorityBadge priority={priority} size="md" />
          </>
        }
        title={followUp.title}
        subtitle={
          <>
            <span className="font-medium text-foreground">{companyName}</span>
            <span aria-hidden="true">·</span>
            <span>{customerName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {formatDate(followUp.followUpDate, "MMM d, yyyy")} at{" "}
              {followUp.followUpTime}
            </span>
          </>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={`/admin/leads?leadId=${followUp.leadId}`} />}
              className="h-9 gap-1.5 rounded-xl bg-surface"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span>Lead · {followUp.leadId}</span>
            </Button>
            <EntityDetailsActionMenu
              label={`${followUp.id} Actions`}
              onEdit={onEdit ? () => onEdit(row) : undefined}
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
        ariaLabel="Follow-up details tabs"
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
                  {followUp.leadId}
                </p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card p-3.5 shadow-card">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Due Date & Time
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                  {formatDate(followUp.followUpDate, "MMM d")} ·{" "}
                  {followUp.followUpTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("history")}
                className="rounded-2xl border border-border/80 bg-card p-3.5 text-left shadow-card transition-all hover:border-primary/40 hover:shadow-elevated"
              >
                <p className="text-[11px] font-medium text-muted-foreground">
                  Audit Events
                </p>
                <p className="mt-1 font-heading text-xl font-semibold text-foreground tabular-nums">
                  {history.length}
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
                  title="Follow-up Schedule & Notes"
                  icon={<CalendarClock className="size-3.5" aria-hidden="true" />}
                >
                  <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    <EntityDetailField
                      label="Follow-up ID"
                      value={
                        <span className="font-mono text-sm">{followUp.id}</span>
                      }
                    />
                    <EntityDetailField
                      label="Scheduled Date & Time"
                      value={
                        <span className="tabular-nums">
                          {formatDate(followUp.followUpDate, "MMM d, yyyy")} at{" "}
                          {followUp.followUpTime}
                        </span>
                      }
                    />
                    <EntityDetailField
                      label="Assigned Employee"
                      value={
                        <span>
                          {employeeName}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            ({employeeRole})
                          </span>
                        </span>
                      }
                    />
                    <EntityDetailField
                      label="Priority"
                      value={
                        <FollowUpPriorityBadge
                          priority={priority}
                          size="md"
                        />
                      }
                    />
                    <EntityDetailField
                      label="Status"
                      value={
                        <FollowUpStatusBadge
                          status={computedStatus}
                          size="md"
                        />
                      }
                    />
                    <EntityDetailField
                      label="Created On"
                      value={
                        <span className="text-xs font-normal text-muted-foreground tabular-nums">
                          {formatDate(followUp.createdAt, "MMM d, yyyy · h:mm a")}
                        </span>
                      }
                    />
                    <EntityDetailField
                      label="Reason"
                      className="sm:col-span-2"
                      value={followUp.title}
                    />
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        Notes
                      </dt>
                      <dd className="mt-1.5 rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5 text-xs leading-relaxed font-normal text-foreground">
                        {followUp.notes || "No additional notes recorded."}
                      </dd>
                    </div>
                  </dl>
                </EntitySectionCard>
              </div>

              <div className="space-y-5 lg:col-span-5">
                <EntitySectionCard
                  title="Previous Call Context"
                  icon={<PhoneCall className="size-3.5" aria-hidden="true" />}
                >
                  {previousCall ? (
                    <div className="space-y-2.5 rounded-xl border border-border/70 bg-background/70 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {previousCall.id}
                        </span>
                        {previousCallOutcome ? (
                          <CallOutcomeBadge outcome={previousCallOutcome} />
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Call date: {previousCallDateLabel}
                      </p>
                      {previousCallNotes ? (
                        <p className="text-xs leading-relaxed text-foreground">
                          {previousCallNotes}
                        </p>
                      ) : null}
                      <Button
                        size="sm"
                        variant="outline"
                        nativeButton={false}
                        render={
                          <Link
                            href={`/admin/call-history?callId=${previousCall.id}`}
                          />
                        }
                        className="h-7 gap-1.5 rounded-lg bg-surface text-xs"
                      >
                        <ExternalLink className="size-3" />
                        <span>View Call Record</span>
                      </Button>
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      icon={<PhoneCall className="size-4" />}
                      title="No previous call linked"
                      description="Call outcomes linked to this follow-up appear here."
                    />
                  )}
                </EntitySectionCard>

                <EntitySectionCard
                  title="Other Follow-ups"
                  icon={<History className="size-3.5" aria-hidden="true" />}
                  action={
                    <Badge variant="secondary" className="text-[10px]">
                      {previousFollowUpsForLead.length}
                    </Badge>
                  }
                >
                  {previousFollowUpsForLead.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border bg-background/50 px-3 py-2.5 text-xs text-muted-foreground">
                      No other follow-ups recorded for {followUp.leadId}.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {previousFollowUpsForLead.slice(0, 4).map((other) => (
                        <div
                          key={other.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/70 px-3 py-2 text-xs"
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
                          <Badge
                            variant="outline"
                            className="shrink-0 text-[10px]"
                          >
                            {other.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </EntitySectionCard>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === "history" ? (
          <div className="space-y-5">
            <EntitySectionCard
              title="Follow-up Audit Trail"
              icon={<History className="size-3.5" aria-hidden="true" />}
              action={
                <Badge variant="secondary" className="text-[10px]">
                  {history.length} event{history.length === 1 ? "" : "s"}
                </Badge>
              }
            >
              <div className="space-y-2">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">
                        {item.action} · {item.summary}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        By {item.actorName}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                      {formatDate(item.timestamp, "MMM d · h:mm a")}
                    </span>
                  </div>
                ))}
              </div>
            </EntitySectionCard>

            <EntitySectionCard
              title={`All Other Follow-ups (${followUp.leadId})`}
              icon={<CalendarClock className="size-3.5" aria-hidden="true" />}
            >
              {previousFollowUpsForLead.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No other follow-ups recorded for this lead.
                </p>
              ) : (
                <div className="space-y-2">
                  {previousFollowUpsForLead.map((other) => (
                    <div
                      key={other.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5 text-xs"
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
            </EntitySectionCard>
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

export function FollowUpDetailsDrawer({
  open,
  onOpenChange,
  row,
  timeline,
  onEdit,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
}: FollowUpDetailsDrawerProps) {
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
        <FollowUpDetailsDialogBody
          key={row.followUp.id}
          row={row}
          timeline={timeline}
          onEdit={onEdit}
          onLogCall={onLogCall}
          onChangeStatus={onChangeStatus}
          onAssignEmployee={onAssignEmployee}
        />
      ) : null}
    </EntityDetailsDialog>
  );
}
