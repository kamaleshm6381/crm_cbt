"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  Download,
  ListFilter,
  PhoneCall,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { CallActivityDialog } from "@/features/leads/components/CallActivityDialog";
import { ChangeStatusDialog } from "@/features/leads/components/ChangeStatusDialog";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { downloadCsvFile } from "@/lib/csv";
import { cn } from "@/lib/utils";
import type { CallHistoryEnrichedRow } from "../types/call-history.types";
import { useCallAnalytics } from "../hooks/useCallAnalytics";
import { useCallFilters } from "../hooks/useCallFilters";
import { useCallHistory } from "../hooks/useCallHistory";
import { buildCallsCsv } from "../utils/call-history.utils";
import { CallAnalytics } from "./CallAnalytics";
import { CallDetailsDrawer } from "./CallDetailsDrawer";
import { CallHistoryFilters } from "./CallHistoryFilters";
import { CallHistoryOverview } from "./CallHistoryOverview";
import { CallHistoryTable } from "./CallHistoryTable";
import { EmployeeCallPerformance } from "./EmployeeCallPerformance";

type CallWorkspaceTab = "logs" | "analytics" | "employees";

export interface CallHistoryViewProps {
  readonly title?: string;
  readonly eyebrow?: string;
  readonly breadcrumbLabel?: string;
}

export function CallHistoryView({
  title = "Call Management",
  eyebrow = "Sales & Lead Management",
  breadcrumbLabel,
}: CallHistoryViewProps = {}) {
  const {
    enrichedCalls,
    employees,
    leadEmployees,
    leads,
    followUps,
    meetings,
    overviewStats,
    employeeCallStats,
    timeline,
    referenceDate,
    isLoading,
    logCallActivity,
    changeLeadStatus,
  } = useCallHistory();

  const [callDialogLead, setCallDialogLead] = useState<LeadRecord | null>(null);
  const [isCallDialogOpen, setIsCallDialogOpen] = useState(false);
  const [statusDialogLead, setStatusDialogLead] = useState<LeadRecord | null>(
    null,
  );

  const callEligibleLeads = useMemo(
    () =>
      leads.filter(
        (lead) =>
          lead.status !== "FOLLOW_UP" &&
          lead.status !== "MEETING_SCHEDULED" &&
          lead.status !== "IN_FUTURE",
      ),
    [leads],
  );

  const handleLogCallForRow = (row: CallHistoryEnrichedRow) => {
    const lead = row.lead ?? leads.find((l) => l.id === row.call.leadId) ?? null;
    setCallDialogLead(lead);
    setIsCallDialogOpen(true);
  };

  const handleChangeStatusForRow = (row: CallHistoryEnrichedRow) => {
    const lead = row.lead ?? leads.find((l) => l.id === row.call.leadId) ?? null;
    if (lead) {
      setStatusDialogLead(lead);
    }
  };

  const {
    draftFilters,
    filteredRows,
    validationError,
    hasActiveFilters,
    hasPendingChanges,
    setSearch,
    updateDraft,
    applyFilters,
    resetFilters,
  } = useCallFilters(enrichedCalls);

  const analytics = useCallAnalytics({
    enrichedCalls,
    employees,
    referenceDate,
  });

  const searchParams = useSearchParams();
  const paramCallId = searchParams.get("callId");
  const [callSelection, setCallSelection] = useState<{
    readonly paramCallId: string | null;
    readonly callId: string | null;
  } | null>(null);
  const selectedCallId =
    callSelection && callSelection.paramCallId === paramCallId
      ? callSelection.callId
      : paramCallId;
  const setSelectedCallId = (callId: string | null) =>
    setCallSelection({ paramCallId, callId });

  const [activeTab, setActiveTab] = useState<CallWorkspaceTab>("logs");

  const selectedCallRow = useMemo(
    () =>
      selectedCallId
        ? (enrichedCalls.find((item) => item.call.id === selectedCallId) ?? null)
        : null,
    [enrichedCalls, selectedCallId],
  );

  const handleExportCsv = () => {
    if (filteredRows.length === 0) {
      return;
    }
    const csv = buildCallsCsv(filteredRows);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`code-baza-call-history-${stamp}.csv`, csv);
  };

  const tabs: ReadonlyArray<{
    readonly id: CallWorkspaceTab;
    readonly label: string;
    readonly icon: typeof ListFilter;
    readonly badge?: number | string;
  }> = [
      {
        id: "logs",
        label: "Call Queue & Logs",
        icon: ListFilter,
        badge: filteredRows.length,
      },
      {
        id: "analytics",
        label: "Call Analytics",
        icon: BarChart3,
        badge: analytics.periodSummary.totalCalls,
      },
      {
        id: "employees",
        label: "Employee Performance",
        icon: Users,
        badge: employees.length,
      },
    ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        badge={
          <StatusBadge tone="info" size="sm">
            {overviewStats.totalCalls} Calls
          </StatusBadge>
        }
        description="Manage active calling pipelines and outbound queues. New leads move directly here for calling; once a call is completed, leads automatically route to their destination category."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Sales & Lead Management", href: "/admin/leads" },
          { label: breadcrumbLabel ?? title },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={filteredRows.length === 0}
              onClick={handleExportCsv}
              className="h-9 gap-1.5 bg-surface shadow-xs"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => {
                setCallDialogLead(null);
                setIsCallDialogOpen(true);
              }}
              className="h-9 gap-1.5 shadow-xs"
            >
              <PhoneCall className="size-3.5" aria-hidden="true" />
              <span>Log Call</span>
            </Button>
          </div>
        }
      />

      <CallHistoryOverview stats={overviewStats} isLoading={isLoading} />

      <div
        role="tablist"
        aria-label="Call history views"
        className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
      >
        {tabs.map((tab) => {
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

      {activeTab === "logs" ? (
        <div className="space-y-4">
          <CallHistoryFilters
            allRows={enrichedCalls}
            filteredCount={filteredRows.length}
            employees={employees}
            draftFilters={draftFilters}
            validationError={validationError}
            hasActiveFilters={hasActiveFilters}
            hasPendingChanges={hasPendingChanges}
            onSearchChange={setSearch}
            onDraftChange={updateDraft}
            onApplyFilters={() => {
              applyFilters();
            }}
            onResetFilters={resetFilters}
          />

          <CallHistoryTable
            rows={filteredRows}
            isLoading={isLoading}
            hasActiveFilters={hasActiveFilters}
            onViewDetails={(row) => setSelectedCallId(row.call.id)}
            onLogCall={handleLogCallForRow}
            onChangeStatus={handleChangeStatusForRow}
            onResetFilters={resetFilters}
          />
        </div>
      ) : null}

      {activeTab === "analytics" ? (
        <CallAnalytics
          dateFilter={analytics.dateFilter}
          onDateFilterChange={analytics.setDateFilter}
          rangeError={analytics.rangeError}
          periodSummary={analytics.periodSummary}
          dailyTrend={analytics.dailyTrend}
          outcomeDistribution={analytics.outcomeDistribution}
          employeeStats={analytics.employeeStats}
        />
      ) : null}

      {activeTab === "employees" ? (
        <EmployeeCallPerformance
          stats={employeeCallStats}
          enrichedCalls={enrichedCalls}
          onInspectCall={(row) => setSelectedCallId(row.call.id)}
        />
      ) : null}

      <CallDetailsDrawer
        open={Boolean(selectedCallRow)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedCallId(null);
          }
        }}
        row={selectedCallRow}
        allEnrichedCalls={enrichedCalls}
        timeline={timeline}
        onSelectCall={setSelectedCallId}
        onLogCall={handleLogCallForRow}
      />

      <CallActivityDialog
        open={isCallDialogOpen}
        onOpenChange={(open) => {
          setIsCallDialogOpen(open);
          if (!open) {
            setCallDialogLead(null);
          }
        }}
        lead={callDialogLead}
        allLeads={callEligibleLeads}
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
        meetings={meetings}
        onSubmit={(values) => {
          changeLeadStatus(values);
          if (values.status === "FOLLOW_UP" || values.status === "MEETING_SCHEDULED" || values.status === "NOT_INTERESTED") {
            setSelectedCallId(null);
          }
        }}
      />
    </div>
  );
}

