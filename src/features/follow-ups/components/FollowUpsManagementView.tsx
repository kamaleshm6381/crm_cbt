"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  ListChecks,
  Plus,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { CallActivityDialog } from "@/features/leads/components/CallActivityDialog";
import { ChangeStatusDialog } from "@/features/leads/components/ChangeStatusDialog";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { cn } from "@/lib/utils";
import { useFollowUpCalendar } from "../hooks/useFollowUpCalendar";
import { useFollowUpFilters } from "../hooks/useFollowUpFilters";
import { useFollowUps } from "../hooks/useFollowUps";
import type { FollowUpEnrichedRow } from "../types/follow-up.types";
import { EmployeeFollowUpSummary } from "./EmployeeFollowUpSummary";
import { FollowUpCalendar } from "./FollowUpCalendar";
import { FollowUpDetailsDrawer } from "./FollowUpDetailsDrawer";
import { FollowUpFilters } from "./FollowUpFilters";
import {
  FollowUpFormDialog,
  type FollowUpDialogMode,
} from "./FollowUpFormDialog";
import {
  FollowUpOverview,
  type FollowUpOverviewFilterKey,
} from "./FollowUpOverview";
import { FollowUpTable } from "./FollowUpTable";
import { TodaysFollowUps } from "./TodaysFollowUps";

type FollowUpWorkspaceTab = "all" | "today" | "calendar" | "employees";

export interface FollowUpsManagementViewProps {
  readonly title?: string;
  readonly eyebrow?: string;
  readonly breadcrumbLabel?: string;
}

export function FollowUpsManagementView({
  title = "Follow-up Management",
  eyebrow = "Sales & Lead Management",
  breadcrumbLabel,
}: FollowUpsManagementViewProps = {}) {
  const {
    followUps,
    enrichedFollowUps,
    todaysFollowUps,
    leads,
    timeline,
    leadEmployees,
    employeeRecords,
    overviewStats,
    employeeSummaries,
    clock,
    isLoading,
    scheduleFollowUp,
    updateFollowUp,
    updateFollowUpPriority,
    completeFollowUp,
    cancelFollowUp,
    logCallActivity,
    changeLeadStatus,
  } = useFollowUps();

  const [activeKpi, setActiveKpi] = useState<FollowUpOverviewFilterKey>("all");

  const kpiSourceRows = useMemo(() => {
    switch (activeKpi) {
      case "today":
        return enrichedFollowUps.filter(
          (row) => row.followUp.followUpDate === clock.dateStr,
        );
      case "upcoming":
        return enrichedFollowUps.filter(
          (row) => row.followUp.followUpDate > clock.dateStr,
        );
      case "overdue":
        return enrichedFollowUps.filter(
          (row) => row.computedStatus === "OVERDUE",
        );
      case "pending":
        return enrichedFollowUps.filter(
          (row) => row.computedStatus === "PENDING",
        );
      case "all":
      default:
        return enrichedFollowUps;
    }
  }, [activeKpi, clock.dateStr, enrichedFollowUps]);

  const {
    filters,
    filteredRows,
    dateError,
    hasActiveFilters: hasFilterControls,
    setSearch,
    setEmployeeId,
    setDateFrom,
    setDateTo,
    setPriorities,
    setStatuses,
    resetFilters: resetFilterControls,
  } = useFollowUpFilters(kpiSourceRows);

  const hasActiveFilters = hasFilterControls || activeKpi !== "all";
  const resetFilters = () => {
    setActiveKpi("all");
    resetFilterControls();
  };

  const calendar = useFollowUpCalendar(filteredRows, clock.dateStr);

  const searchParams = useSearchParams();
  const paramFollowUpId = searchParams.get("followUpId");
  const [followUpSelection, setFollowUpSelection] = useState<{
    readonly paramId: string | null;
    readonly id: string | null;
  } | null>(null);
  const selectedDetailId =
    followUpSelection && followUpSelection.paramId === paramFollowUpId
      ? followUpSelection.id
      : paramFollowUpId;
  const setSelectedDetailId = (id: string | null) =>
    setFollowUpSelection({ paramId: paramFollowUpId, id });

  const [activeTab, setActiveTab] = useState<FollowUpWorkspaceTab>("all");
  const [dialogState, setDialogState] = useState<{
    readonly open: boolean;
    readonly mode: FollowUpDialogMode;
    readonly row: FollowUpEnrichedRow | null;
  }>({
    open: false,
    mode: "create",
    row: null,
  });
  const [statusDialogLead, setStatusDialogLead] = useState<LeadRecord | null>(
    null,
  );
  const [callDialogLead, setCallDialogLead] = useState<LeadRecord | null>(null);

  const selectedDetailRow = useMemo(
    () =>
      selectedDetailId
        ? (enrichedFollowUps.find(
          (item) => item.followUp.id === selectedDetailId,
        ) ?? null)
        : null,
    [enrichedFollowUps, selectedDetailId],
  );

  const openCreateDialog = () =>
    setDialogState({ open: true, mode: "create", row: null });
  const openEditDialog = (row: FollowUpEnrichedRow) =>
    setDialogState({ open: true, mode: "edit", row });
  const openRescheduleDialog = (row: FollowUpEnrichedRow) =>
    setDialogState({ open: true, mode: "reschedule", row });

  const workspaceTabs: ReadonlyArray<{
    readonly id: FollowUpWorkspaceTab;
    readonly label: string;
    readonly icon: typeof ListChecks;
    readonly badge?: number;
  }> = [
      {
        id: "all",
        label: "All Follow-ups",
        icon: ListChecks,
        badge: filteredRows.length,
      },
      {
        id: "today",
        label: "Today's Queue",
        icon: CalendarClock,
        badge: todaysFollowUps.length,
      },
      {
        id: "calendar",
        label: "Calendar View",
        icon: CalendarDays,
        badge: calendar.selectedDateRows.length,
      },
      {
        id: "employees",
        label: "By Employee",
        icon: Users,
        badge: employeeRecords.length,
      },
    ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        badge={
          <StatusBadge tone="info" size="sm">
            {overviewStats.totalFollowUps} Follow-ups
          </StatusBadge>
        }
        description="Track pending, upcoming, and overdue customer callbacks integrated directly with Lead Management, Calls, and Employees."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Sales & Lead Management", href: "/admin/leads" },
          { label: breadcrumbLabel ?? title },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {overviewStats.overdueFollowUps > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveKpi("overdue");
                  setActiveTab("all");
                }}
                className="h-9 gap-1.5 border-danger/35 bg-danger/5 text-danger hover:bg-danger/10"
              >
                <AlertTriangle className="size-3.5" />
                <span>{overviewStats.overdueFollowUps} Overdue</span>
              </Button>
            ) : null}

            <Button
              type="button"
              size="sm"
              onClick={openCreateDialog}
              className="h-9 gap-1.5 shadow-xs"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Create Follow-up</span>
            </Button>
          </div>
        }
      />

      <FollowUpOverview
        stats={overviewStats}
        isLoading={isLoading}
        activeKpi={activeKpi}
        onKpiClick={(key) => {
          setActiveKpi((prev) => (prev === key && key !== "all" ? "all" : key));
          if (activeTab === "calendar" || activeTab === "today") {
            setActiveTab("all");
          }
        }}
      />

      <div
        role="tablist"
        aria-label="Follow-up workspace views"
        className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
      >
        {workspaceTabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary/30 bg-primary/10 text-primary shadow-xs"
                  : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.badge !== undefined ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {activeTab === "all" ? (
        <div className="space-y-4">
          <FollowUpFilters
            allRows={kpiSourceRows}
            filteredCount={filteredRows.length}
            employees={employeeRecords}
            filters={filters}
            dateError={dateError}
            hasActiveFilters={hasActiveFilters}
            onSearchChange={setSearch}
            onEmployeeChange={setEmployeeId}
            onDateFromChange={setDateFrom}
            onDateToChange={setDateTo}
            onPrioritiesChange={setPriorities}
            onStatusesChange={setStatuses}
            onResetFilters={resetFilters}
          />

          <FollowUpTable
            rows={filteredRows}
            isLoading={isLoading}
            hasActiveFilters={hasActiveFilters}
            onViewDetails={(row) => setSelectedDetailId(row.followUp.id)}
            onEditFollowUp={openEditDialog}
            onRescheduleFollowUp={openRescheduleDialog}
            onCompleteFollowUp={completeFollowUp}
            onCancelFollowUp={cancelFollowUp}
            onUpdatePriority={updateFollowUpPriority}
            onLogCall={(row) => {
              const targetLead =
                row.lead ??
                leads.find((item) => item.id === row.followUp.leadId) ??
                null;
              if (targetLead) {
                setCallDialogLead(targetLead);
              }
            }}
            onChangeStatus={(row) => {
              const targetLead =
                row.lead ??
                leads.find((item) => item.id === row.followUp.leadId) ??
                null;
              if (targetLead) {
                setStatusDialogLead(targetLead);
              }
            }}
            onResetFilters={resetFilters}
          />
        </div>
      ) : null}

      {activeTab === "today" ? (
        <TodaysFollowUps
          rows={todaysFollowUps}
          todayDateStr={clock.dateStr}
          onViewDetails={(row) => setSelectedDetailId(row.followUp.id)}
          onReschedule={openRescheduleDialog}
          onLogCall={(row) => {
            if (row.lead) {
              setCallDialogLead(row.lead);
            }
          }}
        />
      ) : null}

      {activeTab === "calendar" ? (
        <FollowUpCalendar
          monthLabel={calendar.monthLabel}
          selectedDateKey={calendar.selectedDateKey}
          calendarCells={calendar.calendarCells}
          selectedDateRows={calendar.selectedDateRows}
          onSelectDate={calendar.setSelectedDateKey}
          onPrevMonth={calendar.prevMonth}
          onNextMonth={calendar.nextMonth}
          onGoToToday={calendar.goToToday}
          onSelectFollowUp={(row) => setSelectedDetailId(row.followUp.id)}
        />
      ) : null}

      {activeTab === "employees" ? (
        <div className="space-y-4">
          <EmployeeFollowUpSummary
            rows={employeeSummaries}
            selectedEmployeeId={filters.employeeId}
            onSelectEmployeeId={setEmployeeId}
          />

          <FollowUpTable
            rows={filteredRows}
            isLoading={isLoading}
            hasActiveFilters={hasActiveFilters}
            onViewDetails={(row) => setSelectedDetailId(row.followUp.id)}
            onEditFollowUp={openEditDialog}
            onRescheduleFollowUp={openRescheduleDialog}
            onCompleteFollowUp={completeFollowUp}
            onCancelFollowUp={cancelFollowUp}
            onUpdatePriority={updateFollowUpPriority}
            onLogCall={(row) => {
              const targetLead =
                row.lead ??
                leads.find((item) => item.id === row.followUp.leadId) ??
                null;
              if (targetLead) {
                setCallDialogLead(targetLead);
              }
            }}
            onChangeStatus={(row) => {
              const targetLead =
                row.lead ??
                leads.find((item) => item.id === row.followUp.leadId) ??
                null;
              if (targetLead) {
                setStatusDialogLead(targetLead);
              }
            }}
            onResetFilters={resetFilters}
          />
        </div>
      ) : null}

      <FollowUpFormDialog
        open={dialogState.open}
        onOpenChange={(open) =>
          setDialogState((prev) => ({ ...prev, open }))
        }
        mode={dialogState.mode}
        initialRow={dialogState.row}
        leads={leads}
        employees={leadEmployees}
        defaultDateStr={clock.dateStr}
        onSubmitFollowUp={({ existingFollowUpId, leadId, values }) => {
          if (existingFollowUpId) {
            updateFollowUp(existingFollowUpId, values);
          } else {
            scheduleFollowUp(leadId, values);
          }
        }}
      />

      <FollowUpDetailsDrawer
        open={Boolean(selectedDetailRow)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDetailId(null);
          }
        }}
        row={selectedDetailRow}
        timeline={timeline}
        onEdit={openEditDialog}
        onReschedule={openRescheduleDialog}
        onComplete={completeFollowUp}
        onCancel={cancelFollowUp}
        onUpdatePriority={updateFollowUpPriority}
        onLogCall={(row) => {
          if (row.lead) {
            setCallDialogLead(row.lead);
          }
        }}
      />

      <CallActivityDialog
        open={callDialogLead !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCallDialogLead(null);
          }
        }}
        lead={callDialogLead}
        employees={leadEmployees}
        onSubmit={(values) => {
          logCallActivity(values);
        }}
      />

      <ChangeStatusDialog
        open={statusDialogLead !== null}
        onOpenChange={(open) => {
          if (!open) {
            setStatusDialogLead(null);
          }
        }}
        lead={statusDialogLead}
        followUps={followUps}
        onSubmit={(values) => {
          changeLeadStatus(values);
          if (values.status !== "FOLLOW_UP") {
            setSelectedDetailId(null);
          }
        }}
      />
    </div>
  );
}

