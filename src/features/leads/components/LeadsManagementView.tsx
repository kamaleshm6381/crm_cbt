"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { RowSelectionState } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { notifyCrm } from "@/stores/notification-store";
import { useLeadsManagement } from "../hooks/use-leads-management";
import type {
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
  LeadStatus,
} from "../types/lead.types";
import { buildLeadsCsv, downloadCsvFile } from "../utils/lead-csv";
import { CallActivityDialog } from "./CallActivityDialog";
import { ChangeStatusDialog } from "./ChangeStatusDialog";
import { FollowUpFormDialog } from "./FollowUpFormDialog";
import { ImportLeadsDialog } from "./ImportLeadsDialog";
import { LeadAssignmentDialog } from "./LeadAssignmentDialog";
import { LeadDetailsDrawer } from "./LeadDetailsDrawer";
import { LeadFormDialog } from "./LeadFormDialog";
import { LeadsBulkActionsBar } from "./LeadsBulkActionsBar";
import { LeadsHeader } from "./LeadsHeader";
import {
  InvalidLeadsKpiGrid,
  type InvalidLeadsKpiFilterKey,
} from "./InvalidLeadsKpiGrid";
import { LeadsKpiGrid, type LeadKpiFilterKey } from "./LeadsKpiGrid";
import {
  MeetingsKpiGrid,
  type MeetingKpiFilterKey,
} from "./MeetingsKpiGrid";
import {
  NotInterestedKpiGrid,
  type NotInterestedKpiFilterKey,
} from "./NotInterestedKpiGrid";
import { LeadsTable } from "./LeadsTable";
import { LeadsToolbar } from "./LeadsToolbar";
import { MeetingFormDialog } from "./MeetingFormDialog";

const emptySubscribe = () => () => { };

export interface LeadsManagementViewProps {
  readonly initialStatuses?: readonly LeadStatus[];
  readonly viewTitle?: string;
  readonly viewDescription?: string;
  readonly eyebrow?: string;
  readonly breadcrumbLabel?: string;
  readonly autoOpenNewLeadForm?: boolean;
}

export function LeadsManagementView({
  initialStatuses,
  viewTitle = "All Leads",
  viewDescription,
  eyebrow = "Sales & Lead Management",
  breadcrumbLabel,
  autoOpenNewLeadForm = false,
}: LeadsManagementViewProps = {}) {
  const router = useRouter();
  const initialFilters = useMemo(
    () => (initialStatuses ? { statuses: initialStatuses } : undefined),
    [initialStatuses],
  );

  const {
    leads,
    filteredLeads,
    employees,
    calls,
    followUps,
    meetings,
    timeline,
    locationOptions,
    kpis,
    filters,
    setFilters,
    resetFilters,
    isLoading,
    addLead,
    updateLead,
    importLeads,
    assignLeads,
    logCallActivity,
    changeLeadStatus,
    scheduleFollowUp,
    updateFollowUp,
    completeFollowUp,
    cancelFollowUp,
    scheduleMeeting,
    updateMeeting,
    completeMeeting,
    cancelMeeting,
  } = useLeadsManagement({ initialFilters });

  const [activeKpi, setActiveKpi] = useState<LeadKpiFilterKey>("all");
  const [activeMeetingKpi, setActiveMeetingKpi] =
    useState<MeetingKpiFilterKey>("all");
  const [activeNotInterestedKpi, setActiveNotInterestedKpi] =
    useState<NotInterestedKpiFilterKey>("all");
  const [activeInvalidKpi, setActiveInvalidKpi] =
    useState<InvalidLeadsKpiFilterKey>("all");
  const isMeetingsView =
    initialStatuses?.length === 1 && initialStatuses[0] === "MEETING_SCHEDULED";
  const isNotInterestedView = Boolean(
    initialStatuses?.includes("NOT_INTERESTED"),
  );
  const isInvalidView =
    initialStatuses?.length === 1 && initialStatuses[0] === "WRONG_NUMBER";
  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () => new Date().toISOString().slice(0, 10),
    () => "2026-11-11",
  );
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [formOpen, setFormOpen] = useState(autoOpenNewLeadForm);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [assignmentTargets, setAssignmentTargets] = useState<LeadRecord[]>([]);
  const [callTargetLead, setCallTargetLead] = useState<LeadRecord | null>(null);
  const [statusTargetLead, setStatusTargetLead] = useState<LeadRecord | null>(
    null,
  );
  const [followUpState, setFollowUpState] = useState<{
    readonly lead: LeadRecord;
    readonly followUp?: LeadFollowUpRecord | null;
  } | null>(null);
  const [meetingState, setMeetingState] = useState<{
    readonly lead: LeadRecord;
    readonly meeting?: LeadMeetingRecord | null;
  } | null>(null);
  const searchParams = useSearchParams();
  const paramLeadId = searchParams.get("leadId");
  const [leadSelection, setLeadSelection] = useState<{
    readonly paramLeadId: string | null;
    readonly leadId: string | null;
  } | null>(null);
  const activeLeadId =
    leadSelection && leadSelection.paramLeadId === paramLeadId
      ? leadSelection.leadId
      : paramLeadId;
  const setActiveLeadId = (leadId: string | null) =>
    setLeadSelection({ paramLeadId, leadId });

  const meetingDateByLeadId = useMemo(() => {
    const map = new Map<string, string>();
    for (const mtg of meetings) {
      if (mtg.status !== "SCHEDULED" && mtg.status !== "RESCHEDULED") {
        continue;
      }
      const existing = map.get(mtg.leadId);
      if (!existing || mtg.meetingDate < existing) {
        map.set(mtg.leadId, mtg.meetingDate);
      }
    }
    for (const lead of leads) {
      if (!map.has(lead.id) && lead.nextMeetingAt) {
        map.set(lead.id, lead.nextMeetingAt.slice(0, 10));
      }
    }
    return map;
  }, [leads, meetings]);

  const meetingMetrics = useMemo(() => {
    let todaysMeetings = 0;
    let dueMeetings = 0;
    let upcomingMeetings = 0;

    for (const lead of filteredLeads) {
      const dateStr = meetingDateByLeadId.get(lead.id);
      if (!dateStr) {
        continue;
      }
      if (dateStr === todayStr) {
        todaysMeetings += 1;
      }
      if (dateStr <= todayStr) {
        dueMeetings += 1;
      } else {
        upcomingMeetings += 1;
      }
    }

    return {
      totalMeetings: filteredLeads.length,
      todaysMeetings,
      dueMeetings,
      upcomingMeetings,
      converted: leads.filter((l) => l.status === "CONVERTED").length,
      notInterested: leads.filter((l) => l.status === "NOT_INTERESTED").length,
    };
  }, [filteredLeads, leads, meetingDateByLeadId, todayStr]);

  const notInterestedMetrics = useMemo(() => {
    const todayMs = Date.parse(`${todayStr}T23:59:59Z`);
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    let highPriorityCount = 0;
    let recentCount = 0;

    for (const lead of filteredLeads) {
      if (lead.priority === "High" || lead.priority === "Urgent") {
        highPriorityCount += 1;
      }
      const activityMs = Date.parse(lead.lastActivityAt || lead.updatedAt);
      if (!Number.isNaN(activityMs) && todayMs - activityMs <= sevenDaysMs) {
        recentCount += 1;
      }
    }

    return {
      totalNotInterested: filteredLeads.length,
      notInterestedOnlyCount: filteredLeads.filter(
        (l) => l.status === "NOT_INTERESTED",
      ).length,
      inFutureCount: filteredLeads.filter((l) => l.status === "IN_FUTURE")
        .length,
      highPriorityCount,
      recentCount,
    };
  }, [filteredLeads, todayStr]);

  const invalidMetrics = useMemo(() => {
    const todayMs = Date.parse(`${todayStr}T23:59:59Z`);
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    let highPriorityCount = 0;
    let recentCount = 0;

    for (const lead of filteredLeads) {
      if (lead.priority === "High" || lead.priority === "Urgent") {
        highPriorityCount += 1;
      }
      const activityMs = Date.parse(lead.lastActivityAt || lead.updatedAt);
      if (!Number.isNaN(activityMs) && todayMs - activityMs <= sevenDaysMs) {
        recentCount += 1;
      }
    }

    return {
      totalInvalid: filteredLeads.length,
      highPriorityCount,
      recentCount,
    };
  }, [filteredLeads, todayStr]);

  const displayedLeads = useMemo(() => {
    if (isInvalidView) {
      if (activeInvalidKpi === "high_priority") {
        return filteredLeads.filter(
          (lead) => lead.priority === "High" || lead.priority === "Urgent",
        );
      }
      if (activeInvalidKpi === "recent") {
        const todayMs = Date.parse(`${todayStr}T23:59:59Z`);
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        return filteredLeads.filter((lead) => {
          const activityMs = Date.parse(lead.lastActivityAt || lead.updatedAt);
          return !Number.isNaN(activityMs) && todayMs - activityMs <= sevenDaysMs;
        });
      }
      return filteredLeads;
    }

    if (isNotInterestedView) {
      if (activeNotInterestedKpi === "not_interested_only") {
        return filteredLeads.filter(
          (lead) => lead.status === "NOT_INTERESTED",
        );
      }
      if (activeNotInterestedKpi === "in_future") {
        return filteredLeads.filter((lead) => lead.status === "IN_FUTURE");
      }
      if (activeNotInterestedKpi === "high_priority") {
        return filteredLeads.filter(
          (lead) => lead.priority === "High" || lead.priority === "Urgent",
        );
      }
      if (activeNotInterestedKpi === "recent") {
        const todayMs = Date.parse(`${todayStr}T23:59:59Z`);
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        return filteredLeads.filter((lead) => {
          const activityMs = Date.parse(lead.lastActivityAt || lead.updatedAt);
          return !Number.isNaN(activityMs) && todayMs - activityMs <= sevenDaysMs;
        });
      }
      return filteredLeads;
    }

    if (isMeetingsView) {
      if (activeMeetingKpi === "today") {
        return filteredLeads.filter(
          (lead) => meetingDateByLeadId.get(lead.id) === todayStr,
        );
      }
      if (activeMeetingKpi === "due") {
        return filteredLeads.filter((lead) => {
          const dateStr = meetingDateByLeadId.get(lead.id);
          return Boolean(dateStr && dateStr <= todayStr);
        });
      }
      if (activeMeetingKpi === "upcoming") {
        return filteredLeads.filter((lead) => {
          const dateStr = meetingDateByLeadId.get(lead.id);
          return Boolean(dateStr && dateStr > todayStr);
        });
      }
      if (activeMeetingKpi === "converted") {
        return leads.filter((lead) => lead.status === "CONVERTED");
      }
      if (activeMeetingKpi === "not_interested") {
        return leads.filter((lead) => lead.status === "NOT_INTERESTED");
      }
      return filteredLeads;
    }

    if (activeKpi === "contacted") {
      const contactedLeadIds = new Set(calls.map((c) => c.leadId));
      return filteredLeads.filter(
        (lead) => lead.status !== "NEW" || contactedLeadIds.has(lead.id),
      );
    }
    if (activeKpi === "follow_ups_due") {
      const pendingLeadIds = new Set(
        followUps
          .filter((fu) => fu.status === "PENDING")
          .map((fu) => fu.leadId),
      );
      return filteredLeads.filter(
        (lead) => lead.status === "FOLLOW_UP" || pendingLeadIds.has(lead.id),
      );
    }
    if (activeKpi === "converted") {
      return filteredLeads.filter((lead) => lead.status === "CONVERTED");
    }
    return filteredLeads;
  }, [
    activeInvalidKpi,
    activeKpi,
    activeMeetingKpi,
    activeNotInterestedKpi,
    calls,
    filteredLeads,
    followUps,
    isInvalidView,
    isMeetingsView,
    isNotInterestedView,
    leads,
    meetingDateByLeadId,
    todayStr,
  ]);

  const selectedIds = Object.keys(rowSelection);
  const selectedLeads = leads.filter((lead) => rowSelection[lead.id]);
  const activeLead = activeLeadId
    ? (leads.find((lead) => lead.id === activeLeadId) ?? null)
    : null;

  const handleExport = (targetLeads: readonly LeadRecord[], suffix: string) => {
    const csv = buildLeadsCsv(targetLeads, employees);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`code-blaza-leads-${suffix}-${stamp}.csv`, csv);
    notifyCrm({
      title: "Leads Exported",
      message: `Downloaded ${targetLeads.length} lead${targetLeads.length === 1 ? "" : "s"} (${suffix} view) as CSV.`,
      tone: "success",
      category: "lead_crud",
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <LeadsHeader
        totalCount={displayedLeads.length}
        title={viewTitle}
        description={viewDescription}
        eyebrow={eyebrow}
        breadcrumbLabel={breadcrumbLabel}
        onNewLead={() => {
          setEditingLead(null);
          setFormOpen(true);
        }}
        onImportLeads={() => setImportOpen(true)}
        onExportLeads={() =>
          handleExport(
            displayedLeads,
            (breadcrumbLabel ?? viewTitle).toLowerCase().replace(/\s+/g, "-"),
          )
        }
      />

      {isInvalidView ? (
        <InvalidLeadsKpiGrid
          totalInvalid={invalidMetrics.totalInvalid}
          highPriorityCount={invalidMetrics.highPriorityCount}
          recentCount={invalidMetrics.recentCount}
          isLoading={isLoading}
          activeKpi={activeInvalidKpi}
          onKpiClick={(key) =>
            setActiveInvalidKpi((prev) =>
              prev === key && key !== "all" ? "all" : key,
            )
          }
        />
      ) : isNotInterestedView ? (
        <NotInterestedKpiGrid
          totalNotInterested={notInterestedMetrics.totalNotInterested}
          notInterestedOnlyCount={notInterestedMetrics.notInterestedOnlyCount}
          inFutureCount={notInterestedMetrics.inFutureCount}
          highPriorityCount={notInterestedMetrics.highPriorityCount}
          recentCount={notInterestedMetrics.recentCount}
          isLoading={isLoading}
          activeKpi={activeNotInterestedKpi}
          onKpiClick={(key) =>
            setActiveNotInterestedKpi((prev) =>
              prev === key && key !== "all" ? "all" : key,
            )
          }
        />
      ) : isMeetingsView ? (
        <MeetingsKpiGrid
          totalMeetings={meetingMetrics.totalMeetings}
          todaysMeetings={meetingMetrics.todaysMeetings}
          dueMeetings={meetingMetrics.dueMeetings}
          upcomingMeetings={meetingMetrics.upcomingMeetings}
          converted={meetingMetrics.converted}
          notInterested={meetingMetrics.notInterested}
          isLoading={isLoading}
          activeKpi={activeMeetingKpi}
          onKpiClick={(key) =>
            setActiveMeetingKpi((prev) =>
              prev === key && key !== "all" ? "all" : key,
            )
          }
        />
      ) : (
        <LeadsKpiGrid
          total={kpis.total}
          contactedLeads={kpis.contactedLeads}
          followUpsDue={kpis.followUpsDue}
          converted={kpis.converted}
          isLoading={isLoading}
          activeKpi={activeKpi}
          onKpiClick={(key) =>
            setActiveKpi((prev) => (prev === key && key !== "all" ? "all" : key))
          }
        />
      )}

      {(
        isInvalidView
          ? activeInvalidKpi !== "all"
          : isNotInterestedView
            ? activeNotInterestedKpi !== "all"
            : isMeetingsView
              ? activeMeetingKpi !== "all"
              : activeKpi !== "all"
      ) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/5 px-4 py-2.5 text-xs text-foreground animate-in fade-in-50">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-primary">Active Card Filter:</span>
            <span className="font-medium text-foreground">
              {isInvalidView ? (
                <>
                  {activeInvalidKpi === "high_priority" &&
                    `High Priority (${displayedLeads.length} records)`}
                  {activeInvalidKpi === "recent" &&
                    `Recent (Last 7 Days) (${displayedLeads.length} records)`}
                </>
              ) : isNotInterestedView ? (
                <>
                  {activeNotInterestedKpi === "not_interested_only" &&
                    `Not Interested (${displayedLeads.length} records)`}
                  {activeNotInterestedKpi === "in_future" &&
                    `In Future (${displayedLeads.length} records)`}
                  {activeNotInterestedKpi === "high_priority" &&
                    `High Priority (${displayedLeads.length} records)`}
                  {activeNotInterestedKpi === "recent" &&
                    `Recent (Last 7 Days) (${displayedLeads.length} records)`}
                </>
              ) : isMeetingsView ? (
                <>
                  {activeMeetingKpi === "today" &&
                    `Today's Meetings (${displayedLeads.length} records)`}
                  {activeMeetingKpi === "due" &&
                    `Due Meetings (${displayedLeads.length} records)`}
                  {activeMeetingKpi === "upcoming" &&
                    `Upcoming Meetings (${displayedLeads.length} records)`}
                  {activeMeetingKpi === "converted" &&
                    `Converted (${displayedLeads.length} records)`}
                  {activeMeetingKpi === "not_interested" &&
                    `Not Interested (${displayedLeads.length} records)`}
                </>
              ) : (
                <>
                  {activeKpi === "contacted" &&
                    `Contacted Leads (${displayedLeads.length} records)`}
                  {activeKpi === "follow_ups_due" &&
                    `Follow-ups Due (${displayedLeads.length} records)`}
                  {activeKpi === "converted" &&
                    `Converted Leads (${displayedLeads.length} records)`}
                </>
              )}
            </span>
            <span className="text-muted-foreground">
              — Displaying only leads matching this metric
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveKpi("all");
              setActiveMeetingKpi("all");
              setActiveNotInterestedKpi("all");
              setActiveInvalidKpi("all");
            }}
            className="font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
          >
            {isInvalidView
              ? "Clear Filter (Show All Invalid Leads)"
              : isNotInterestedView
                ? "Clear Filter (Show All Not Interested)"
                : isMeetingsView
                  ? "Clear Filter (Show All Meetings)"
                  : "Clear Filter (Show All Leads)"}
          </button>
        </div>
      ) : null}

      <LeadsToolbar
        filters={filters}
        employees={employees}
        locationOptions={locationOptions}
        onFiltersChange={setFilters}
        onResetFilters={() => {
          resetFilters();
          setActiveKpi("all");
          setActiveMeetingKpi("all");
          setActiveNotInterestedKpi("all");
          setActiveInvalidKpi("all");
        }}
      />

      <LeadsBulkActionsBar
        selectedCount={selectedIds.length}
        onBulkAssign={() => setAssignmentTargets(selectedLeads)}
        onExportSelected={() => handleExport(selectedLeads, "selected")}
        onClearSelection={() => setRowSelection({})}
      />

      <LeadsTable
        leads={displayedLeads}
        employees={employees}
        followUps={followUps}
        meetings={meetings}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        isLoading={isLoading}
        onViewDetails={(lead) => setActiveLeadId(lead.id)}
        onEditLead={(lead) => {
          setEditingLead(lead);
          setFormOpen(true);
        }}
        onAssignLead={(lead) => setAssignmentTargets([lead])}
        onLogCall={(lead) => setCallTargetLead(lead)}
        onChangeStatus={(lead) => setStatusTargetLead(lead)}
        onScheduleFollowUp={(lead) => setFollowUpState({ lead, followUp: null })}
        onScheduleMeeting={(lead) => setMeetingState({ lead, meeting: null })}
        onResetFilters={() => {
          resetFilters();
          setActiveKpi("all");
          setActiveMeetingKpi("all");
        }}
      />

      {autoOpenNewLeadForm && !formOpen ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/5 p-4 text-xs text-foreground">
          <div>
            <p className="font-semibold text-primary">New Lead Modal Closed</p>
            <p className="text-muted-foreground">
              Click the button to reopen the Add New Lead form modal, or browse all leads below.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setFormOpen(true)}
            className="gap-1.5 shadow-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Open Lead Form Modal</span>
          </Button>
        </div>
      ) : null}

      <LeadFormDialog
        open={formOpen}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen);
          if (!nextOpen && autoOpenNewLeadForm) {
            router.push("/admin/leads");
          }
        }}
        lead={editingLead}
        existingLeads={leads}
        employees={employees}
        onSubmit={(values) => {
          if (editingLead) {
            updateLead(editingLead.id, values);
          } else {
            addLead(values);
            if (autoOpenNewLeadForm) {
              router.push("/admin/leads");
            }
          }
        }}
      />

      <ImportLeadsDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        existingLeads={leads}
        onImport={importLeads}
      />

      <LeadAssignmentDialog
        open={assignmentTargets.length > 0}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setAssignmentTargets([]);
          }
        }}
        targetLeads={assignmentTargets}
        employees={employees}
        onAssign={(leadIds, employeeId, note) => {
          assignLeads(leadIds, employeeId, note);
          if (leadIds.length > 1) {
            setRowSelection({});
          }
        }}
      />

      <CallActivityDialog
        open={callTargetLead !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setCallTargetLead(null);
          }
        }}
        lead={callTargetLead}
        employees={employees}
        onSubmit={(values) => {
          logCallActivity(values);
        }}
      />

      <ChangeStatusDialog
        open={statusTargetLead !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setStatusTargetLead(null);
          }
        }}
        lead={statusTargetLead}
        followUps={followUps}
        meetings={meetings}
        onSubmit={(values) => {
          changeLeadStatus(values);
          if (
            initialStatuses &&
            initialStatuses.length > 0 &&
            !initialStatuses.includes(values.status)
          ) {
            setActiveLeadId(null);
          }
        }}
      />

      <FollowUpFormDialog
        open={followUpState !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setFollowUpState(null);
          }
        }}
        lead={followUpState?.lead ?? null}
        followUp={followUpState?.followUp ?? null}
        employees={employees}
        onSave={(values, existingId) => {
          if (!followUpState) {
            return;
          }
          if (existingId) {
            updateFollowUp(existingId, values);
          } else {
            scheduleFollowUp(followUpState.lead.id, values);
          }
        }}
      />

      <MeetingFormDialog
        open={meetingState !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setMeetingState(null);
          }
        }}
        lead={meetingState?.lead ?? null}
        meeting={meetingState?.meeting ?? null}
        employees={employees}
        onSave={(values, existingId) => {
          if (!meetingState) {
            return;
          }
          if (existingId) {
            updateMeeting(existingId, values);
          } else {
            scheduleMeeting(meetingState.lead.id, values);
          }
        }}
      />

      <LeadDetailsDrawer
        open={activeLead !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setActiveLeadId(null);
          }
        }}
        lead={activeLead}
        employees={employees}
        calls={calls}
        followUps={followUps}
        meetings={meetings}
        timeline={timeline}
        onEditLead={(lead) => {
          setEditingLead(lead);
          setFormOpen(true);
        }}
        onAssignLead={(lead) => setAssignmentTargets([lead])}
        onLogCall={(lead) => setCallTargetLead(lead)}
        onScheduleFollowUp={(lead) => setFollowUpState({ lead, followUp: null })}
        onEditFollowUp={(lead, followUp) =>
          setFollowUpState({ lead, followUp })
        }
        onCompleteFollowUp={completeFollowUp}
        onCancelFollowUp={cancelFollowUp}
        onScheduleMeeting={(lead) => setMeetingState({ lead, meeting: null })}
        onEditMeeting={(lead, meeting) => setMeetingState({ lead, meeting })}
        onCompleteMeeting={completeMeeting}
        onCancelMeeting={cancelMeeting}
      />
    </div>
  );
}
