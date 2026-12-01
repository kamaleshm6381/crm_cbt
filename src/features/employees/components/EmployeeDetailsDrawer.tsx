"use client";

import { useMemo, useState } from "react";
import {
  Briefcase,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  History,
  Mail,
  Pencil,
  Phone,
  PhoneCall,
  Power,
  Target,
  UserCheck,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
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
import { LeadStatusBadge } from "@/features/leads/components/LeadStatusBadge";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { formatDate, getInitials } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  EmployeeActivityItem,
  EmployeeActivityKind,
  EmployeeEnrichedRow,
  EmployeeRecord,
} from "../types/employee.types";
import {
  EmployeeActivityKindBadge,
  EmployeeStatusBadge,
} from "./EmployeeStatusBadge";

type DrawerTab = "overview" | "activity" | "leads";

export interface EmployeeDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly row: EmployeeEnrichedRow | null;
  readonly assignedLeads: readonly LeadRecord[];
  readonly activityHistory: readonly EmployeeActivityItem[];
  readonly onEditEmployee: (employee: EmployeeRecord) => void;
  readonly onToggleStatus: (employeeId: string) => void;
  readonly onOpenTargets?: (employeeId: string) => void;
}

const ACTIVITY_ICONS: Record<EmployeeActivityKind, typeof History> = {
  call: PhoneCall,
  follow_up: CalendarClock,
  meeting: CalendarCheck2,
  assignment: UserCheck,
  status_change: History,
};

function TargetProgressBar({
  label,
  actual,
  target,
  pct,
}: {
  readonly label: string;
  readonly actual: number;
  readonly target: number;
  readonly pct: number;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {actual} / {target} ({pct}%)
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            pct >= 80
              ? "bg-success"
              : pct >= 50
                ? "bg-primary"
                : "bg-amber-500",
          )}
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
    </div>
  );
}

export function EmployeeDetailsDrawer({
  open,
  onOpenChange,
  row,
  assignedLeads,
  activityHistory,
  onEditEmployee,
  onToggleStatus,
  onOpenTargets,
}: EmployeeDetailsDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>("overview");
  const [activityFilter, setActivityFilter] = useState<
    "all" | EmployeeActivityKind
  >("all");

  const filteredActivity = useMemo(() => {
    if (activityFilter === "all") {
      return activityHistory;
    }
    return activityHistory.filter((item) => item.kind === activityFilter);
  }, [activityFilter, activityHistory]);

  if (!row) {
    return null;
  }

  const { employee, metrics } = row;
  const isActive = employee.status === "ACTIVE";
  const totalFollowUps = metrics.followUpsPending + metrics.followUpsCompleted;
  const totalMeetings = metrics.meetingsScheduled + metrics.meetingsCompleted;

  const tabs: ReadonlyArray<{
    readonly id: DrawerTab;
    readonly label: string;
    readonly count?: number;
  }> = [
    { id: "overview", label: "Overview" },
    { id: "activity", label: "Activity History", count: activityHistory.length },
    { id: "leads", label: "Assigned Leads", count: assignedLeads.length },
  ];

  const performanceStats = [
    { label: "Total Assigned Leads", value: metrics.assignedLeads },
    { label: "Total Calls", value: metrics.totalCalls },
    { label: "Connected Calls", value: metrics.connectedCalls },
    {
      label: "Follow-ups",
      value: `${totalFollowUps}`,
      hint: `${metrics.followUpsCompleted} done · ${metrics.followUpsPending} pending`,
    },
    {
      label: "Meetings Scheduled",
      value: `${totalMeetings}`,
      hint: `${metrics.meetingsCompleted} completed`,
    },
    { label: "Converted Leads", value: metrics.convertedLeads },
    { label: "Conversion Rate", value: `${metrics.conversionRate}%` },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-border bg-surface p-0 sm:max-w-2xl"
      >
        <SheetHeader className="border-b border-border bg-background/60 px-6 py-5 pr-12">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-muted-foreground">
              {employee.employeeCode}
            </span>
            <EmployeeStatusBadge status={employee.status} />
            <Badge variant="outline" className="text-[11px] font-normal">
              {employee.department}
            </Badge>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <Avatar className="size-11 border border-border">
              <AvatarFallback className="bg-primary/10 font-heading text-sm font-semibold text-primary">
                {employee.initials || getInitials(employee.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <SheetTitle className="truncate font-heading text-xl font-semibold text-foreground">
                {employee.name}
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                {employee.designation} · {employee.department}
              </SheetDescription>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => onEditEmployee(employee)}
              className="h-8 gap-1.5"
            >
              <Pencil className="size-3.5" />
              <span>Edit Profile</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onToggleStatus(employee.id)}
              className="h-8 gap-1.5 bg-surface"
            >
              {isActive ? (
                <>
                  <Power className="size-3.5 text-amber-600" />
                  <span>Deactivate</span>
                </>
              ) : (
                <>
                  <UserCheck className="size-3.5 text-success" />
                  <span>Activate</span>
                </>
              )}
            </Button>

            {onOpenTargets ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onOpenTargets(employee.id);
                }}
                className="h-8 gap-1.5 bg-surface"
              >
                <Target className="size-3.5" />
                <span>Configure Targets</span>
              </Button>
            ) : null}
          </div>
        </SheetHeader>

        <div
          role="tablist"
          aria-label="Employee details tabs"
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
            <div className="space-y-6">
              <section className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Personal Information
                </h3>
                <div className="grid gap-3 rounded-xl border border-border bg-background/50 p-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">
                      Full Name
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {employee.name}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">
                      Employee ID
                    </p>
                    <p className="font-mono text-sm font-medium text-foreground">
                      {employee.employeeCode}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">Email</p>
                    <p className="inline-flex items-center gap-1.5 text-sm text-foreground">
                      <Mail className="size-3.5 text-muted-foreground" />
                      {employee.email}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">Phone</p>
                    <p className="inline-flex items-center gap-1.5 text-sm text-foreground tabular-nums">
                      <Phone className="size-3.5 text-muted-foreground" />
                      {employee.phone}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">
                      Designation
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {employee.designation}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">
                      Department
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {employee.department}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">
                      Joining Date
                    </p>
                    <p className="text-sm text-foreground">
                      {formatDate(employee.joiningDate, "MMM d, yyyy")}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground">
                      Account Status
                    </p>
                    <div>
                      <EmployeeStatusBadge status={employee.status} size="sm" />
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Performance Overview
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {performanceStats.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-border bg-background/50 p-3"
                    >
                      <p className="text-[11px] text-muted-foreground">
                        {item.label}
                      </p>
                      <p className="mt-1 font-heading text-lg font-semibold text-foreground tabular-nums">
                        {item.value}
                      </p>
                      {item.hint ? (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {item.hint}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3 rounded-xl border border-border bg-background/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Monthly Target Attainment
                  </h3>
                  <Badge variant="secondary" className="tabular-nums">
                    {metrics.overallTargetPct}% overall
                  </Badge>
                </div>
                <div className="space-y-3">
                  <TargetProgressBar
                    label="Monthly Lead Target"
                    actual={metrics.assignedLeads}
                    target={employee.monthlyLeadTarget}
                    pct={metrics.leadTargetPct}
                  />
                  <TargetProgressBar
                    label="Monthly Call Target"
                    actual={metrics.callsCompleted}
                    target={employee.monthlyCallTarget}
                    pct={metrics.callTargetPct}
                  />
                  <TargetProgressBar
                    label="Monthly Conversion Target"
                    actual={metrics.convertedLeads}
                    target={employee.monthlyConversionTarget}
                    pct={metrics.conversionTargetPct}
                  />
                  <TargetProgressBar
                    label="Monthly Meeting Target"
                    actual={totalMeetings}
                    target={employee.monthlyMeetingTarget}
                    pct={metrics.meetingTargetPct}
                  />
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Recent Activity History
                  </h3>
                  {activityHistory.length > 0 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab("activity")}
                      className="h-7 px-2 text-xs text-primary"
                    >
                      View all ({activityHistory.length})
                    </Button>
                  ) : null}
                </div>

                {activityHistory.length === 0 ? (
                  <EmptyState
                    compact
                    icon={<History className="size-4" />}
                    title="No activity recorded yet"
                    description="Logged calls, lead assignments, and follow-ups for this employee will appear here."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {activityHistory.slice(0, 4).map((item) => {
                      const Icon = ACTIVITY_ICONS[item.kind];
                      return (
                        <div
                          key={item.id}
                          className="flex items-start gap-3 rounded-xl border border-border bg-background/50 p-3"
                        >
                          <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-muted-foreground">
                            <Icon className="size-3.5" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="truncate text-xs font-semibold text-foreground">
                                {item.title}
                              </p>
                              <EmployeeActivityKindBadge kind={item.kind} />
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {item.leadName} ({item.leadId}) ·{" "}
                              {item.description}
                            </p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                              {formatDate(item.timestamp, "MMM d, yyyy · h:mm a")}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : null}

          {activeTab === "activity" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "call", label: "Calls" },
                    { id: "assignment", label: "Assignments" },
                    { id: "follow_up", label: "Follow-ups" },
                    { id: "meeting", label: "Meetings" },
                    { id: "status_change", label: "Status Changes" },
                  ] as const
                ).map((chip) => (
                  <Button
                    key={chip.id}
                    type="button"
                    size="sm"
                    variant={activityFilter === chip.id ? "default" : "outline"}
                    onClick={() => setActivityFilter(chip.id)}
                    className="h-7 px-2.5 text-xs"
                  >
                    {chip.label}
                  </Button>
                ))}
              </div>

              {filteredActivity.length === 0 ? (
                <EmptyState
                  compact
                  icon={<History className="size-5" />}
                  title="No matching activity"
                  description="No recorded calls, follow-ups, meetings, or assignments match this filter."
                />
              ) : (
                <div className="space-y-2.5">
                  {filteredActivity.map((item) => {
                    const Icon = ACTIVITY_ICONS[item.kind];
                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 rounded-xl border border-border bg-background/50 p-3.5"
                      >
                        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-muted-foreground">
                          <Icon className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-foreground">
                              {item.title}
                            </p>
                            <EmployeeActivityKindBadge kind={item.kind} />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Lead:{" "}
                            <span className="font-medium text-foreground">
                              {item.leadName}
                            </span>{" "}
                            <span className="font-mono">({item.leadId})</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.description}
                          </p>
                          <p className="text-[11px] text-muted-foreground tabular-nums">
                            {formatDate(item.timestamp, "MMM d, yyyy · h:mm a")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {activeTab === "leads" ? (
            <div className="space-y-3">
              {!isActive && assignedLeads.length > 0 ? (
                <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <p>
                    This employee is currently <strong>Inactive</strong>. Their{" "}
                    {assignedLeads.length} existing assigned lead
                    {assignedLeads.length === 1 ? "" : "s"} remain preserved and
                    can be reassigned from Lead Management whenever needed.
                  </p>
                </div>
              ) : null}

              {assignedLeads.length === 0 ? (
                <EmptyState
                  compact
                  icon={<Briefcase className="size-5" />}
                  title="No assigned leads"
                  description="Assign leads from Lead Management or Location Explorer to see them linked here."
                />
              ) : (
                <div className="space-y-2.5">
                  {assignedLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3.5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">
                            {lead.id}
                          </span>
                          <p className="truncate text-sm font-medium text-foreground">
                            {lead.businessName}
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {lead.requiredService} · {lead.town}, {lead.district}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <LeadStatusBadge status={lead.status} size="sm" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

