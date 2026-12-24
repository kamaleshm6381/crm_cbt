"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { RowSelectionState } from "@tanstack/react-table";
import { BellRing, FileText, Plus } from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClientsManagement } from "@/features/clients/hooks/useClientsManagement";
import { triggerConvertedClientBillingSetup } from "@/features/clients/stores/client-conversion-store";
import { notifyCrm } from "@/stores/notification-store";
import { useLeadsManagement } from "../hooks/use-leads-management";
import type {
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
  LeadStatus,
} from "../types/lead.types";
import { buildLeadsCsv, downloadCsvFile } from "../utils/lead-csv";
import { getLocalDateInputValue } from "../utils/lead-helpers";
import { CallActivityDialog } from "./CallActivityDialog";
import { ChangeStatusDialog } from "./ChangeStatusDialog";
import { ConvertedLeadsKpiGrid } from "./ConvertedLeadsKpiGrid";
import { FollowUpFormDialog } from "./FollowUpFormDialog";
import { FutureLeadsKpiGrid } from "./FutureLeadsKpiGrid";
import { ImportLeadsDialog } from "./ImportLeadsDialog";
import { LeadAssignmentDialog } from "./LeadAssignmentDialog";
import { LeadDetailsDrawer } from "./LeadDetailsDrawer";
import { LeadFormDialog } from "./LeadFormDialog";
import { LeadsBulkActionsBar } from "./LeadsBulkActionsBar";
import { LeadsHeader } from "./LeadsHeader";
import { InvalidLeadsKpiGrid } from "./InvalidLeadsKpiGrid";
import { LeadsKpiGrid } from "./LeadsKpiGrid";
import { MeetingsKpiGrid } from "./MeetingsKpiGrid";
import { NotInterestedKpiGrid } from "./NotInterestedKpiGrid";
import { LeadsTable } from "./LeadsTable";
import { LeadsToolbar } from "./LeadsToolbar";
import { MeetingFormDialog } from "./MeetingFormDialog";
import { MeetingUpdateDialog } from "./MeetingUpdateDialog";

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
  const { session, can } = useAuth();
  const isLeadGenerator = session?.role === "LEAD_GENERATOR";
  const initialFilters = useMemo(
    () => (initialStatuses ? { statuses: initialStatuses } : undefined),
    [initialStatuses],
  );

  const {
    leads,
    deletedLeads,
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
    deleteLeads,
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

  const isAllLeadsView = !initialStatuses || initialStatuses.length === 0;
  const isMeetingsView =
    initialStatuses?.length === 1 && initialStatuses[0] === "MEETING_SCHEDULED";
  const isFutureView =
    initialStatuses?.length === 1 && initialStatuses[0] === "IN_FUTURE";
  const isNotInterestedView =
    initialStatuses?.length === 1 && initialStatuses[0] === "NOT_INTERESTED";
  const isInvalidView =
    initialStatuses?.length === 1 && initialStatuses[0] === "WRONG_NUMBER";
  const isConvertedView =
    initialStatuses?.length === 1 && initialStatuses[0] === "CONVERTED";
  const { clients, contracts } = useClientsManagement();
  const clientByLeadId = useMemo(() => {
    const activeContractByClient = new Map<
      string,
      { readonly quotationNumber: string; readonly totalInr: number }
    >();
    for (const contract of contracts) {
      if (contract.status === "ACTIVE" || !activeContractByClient.has(contract.clientId)) {
        activeContractByClient.set(contract.clientId, {
          quotationNumber: contract.quotationNumber,
          totalInr: contract.totalQuotationAmountInr,
        });
      }
    }

    const map = new Map<
      string,
      {
        readonly id: string;
        readonly businessName: string;
        readonly quotationNumber?: string;
        readonly quotationTotalInr?: number;
      }
    >();
    for (const client of clients) {
      if (client.leadId) {
        const contractInfo = activeContractByClient.get(client.id);
        map.set(client.leadId, {
          id: client.id,
          businessName: client.businessName,
          quotationNumber: contractInfo?.quotationNumber,
          quotationTotalInr: contractInfo?.totalInr ?? client.billAmountInr,
        });
      }
    }
    return map;
  }, [clients, contracts]);
  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () => getLocalDateInputValue(),
    () => "2026-12-20",
  );
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [dueFilters, setDueFilters] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(autoOpenNewLeadForm);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [assignmentTargets, setAssignmentTargets] = useState<LeadRecord[]>([]);
  const [deleteTargetLeads, setDeleteTargetLeads] = useState<
    readonly LeadRecord[]
  >([]);
  const [callTargetLead, setCallTargetLead] = useState<LeadRecord | null>(null);
  const [statusTargetLead, setStatusTargetLead] = useState<LeadRecord | null>(
    null,
  );
  const [meetingUpdateTargetLead, setMeetingUpdateTargetLead] =
    useState<LeadRecord | null>(null);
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

  const futureMetrics = useMemo(() => {
    const availableNowLeads: LeadRecord[] = [];
    let upcomingCount = 0;
    let unscheduledCount = 0;

    for (const lead of filteredLeads) {
      if (!lead.futureContactDate) {
        unscheduledCount += 1;
      } else if (lead.futureContactDate <= todayStr) {
        availableNowLeads.push(lead);
      } else {
        upcomingCount += 1;
      }
    }

    return {
      totalFuture: filteredLeads.length,
      availableNowCount: availableNowLeads.length,
      upcomingCount,
      unscheduledCount,
      availableNowLeads,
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

  const convertedMetrics = useMemo(() => {
    const pendingQuotationLeads: LeadRecord[] = [];
    let movedToClientsCount = 0;
    let quotationPortfolioInr = 0;

    for (const lead of filteredLeads) {
      const linked = clientByLeadId.get(lead.id);
      if (linked) {
        movedToClientsCount += 1;
        quotationPortfolioInr += linked.quotationTotalInr ?? 0;
      } else {
        pendingQuotationLeads.push(lead);
      }
    }

    return {
      totalConverted: filteredLeads.length,
      pendingQuotationLeads,
      pendingQuotationCount: pendingQuotationLeads.length,
      movedToClientsCount,
      quotationPortfolioInr,
    };
  }, [clientByLeadId, filteredLeads]);

  const dueFilterConfig = useMemo(() => {
    if (isMeetingsView) {
      let todayCount = 0;
      let overdueCount = 0;
      let upcomingCount = 0;
      let pendingCount = 0;
      for (const lead of filteredLeads) {
        const d = meetingDateByLeadId.get(lead.id);
        if (!d) pendingCount += 1;
        else if (d === todayStr) todayCount += 1;
        else if (d < todayStr) overdueCount += 1;
        else upcomingCount += 1;
      }
      return {
        label: "Meeting Due",
        options: [
          { label: "Due Today", value: "today", count: todayCount },
          { label: "Overdue / Past Due", value: "overdue", count: overdueCount },
          { label: "Upcoming", value: "upcoming", count: upcomingCount },
          { label: "Pending Schedule", value: "pending", count: pendingCount },
        ],
      };
    }

    if (isConvertedView) {
      let pendingCount = 0;
      let movedCount = 0;
      for (const lead of filteredLeads) {
        if (clientByLeadId.has(lead.id)) movedCount += 1;
        else pendingCount += 1;
      }
      return {
        label: "Quotation Status",
        options: [
          { label: "Pending Quotation", value: "pending_quotation", count: pendingCount },
          { label: "Moved to Clients", value: "moved_to_client", count: movedCount },
        ],
      };
    }

    if (isFutureView) {
      let dueNowCount = 0;
      let upcomingCount = 0;
      let pendingDateCount = 0;
      for (const lead of filteredLeads) {
        if (!lead.futureContactDate) pendingDateCount += 1;
        else if (lead.futureContactDate <= todayStr) dueNowCount += 1;
        else upcomingCount += 1;
      }
      return {
        label: "Contact Due",
        options: [
          { label: "Available Now (Due)", value: "due_now", count: dueNowCount },
          { label: "Upcoming Scheduled", value: "upcoming", count: upcomingCount },
          { label: "Pending Date (Optional)", value: "pending", count: pendingDateCount },
        ],
      };
    }

    return null;
  }, [
    clientByLeadId,
    filteredLeads,
    isConvertedView,
    isFutureView,
    isMeetingsView,
    meetingDateByLeadId,
    todayStr,
  ]);

  const roleScopedLeads = useMemo(() => {
    if (!session) return filteredLeads;
    if (session.role === "ADMIN" || session.role === "SALES_MANAGER") {
      return filteredLeads;
    }
    if (session.role === "LEAD_GENERATOR") {
      return filteredLeads.filter((l) => l.createdBy === session.employeeId);
    }
    if (session.role === "FIELD_EXECUTIVE") {
      return filteredLeads.filter((l) => l.fieldExecutiveId === session.employeeId);
    }
    return filteredLeads.filter(
      (l) =>
        l.assignedEmployeeId === session.employeeId ||
        l.followUpOwnerId === session.employeeId,
    );
  }, [filteredLeads, session]);

  const displayedLeads = useMemo(() => {
    if (dueFilters.length === 0 || !dueFilterConfig) {
      return roleScopedLeads;
    }
    return roleScopedLeads.filter((lead) => {
      if (isMeetingsView) {
        const d = meetingDateByLeadId.get(lead.id);
        const bucket = !d
          ? "pending"
          : d === todayStr
            ? "today"
            : d < todayStr
              ? "overdue"
              : "upcoming";
        return dueFilters.includes(bucket);
      }
      if (isConvertedView) {
        const bucket = clientByLeadId.has(lead.id)
          ? "moved_to_client"
          : "pending_quotation";
        return dueFilters.includes(bucket);
      }
      if (isFutureView) {
        const bucket = !lead.futureContactDate
          ? "pending"
          : lead.futureContactDate <= todayStr
            ? "due_now"
            : "upcoming";
        return dueFilters.includes(bucket);
      }
      return true;
    });
  }, [
    clientByLeadId,
    dueFilterConfig,
    dueFilters,
    filteredLeads,
    isConvertedView,
    isFutureView,
    isMeetingsView,
    meetingDateByLeadId,
    todayStr,
  ]);

  const handleResetAllFilters = () => {
    setDueFilters([]);
    resetFilters();
  };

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
        />
      ) : isConvertedView ? (
        <ConvertedLeadsKpiGrid
          totalConverted={convertedMetrics.totalConverted}
          pendingQuotationCount={convertedMetrics.pendingQuotationCount}
          movedToClientsCount={convertedMetrics.movedToClientsCount}
          quotationPortfolioInr={convertedMetrics.quotationPortfolioInr}
          isLoading={isLoading}
        />
      ) : isFutureView ? (
        <FutureLeadsKpiGrid
          totalFuture={futureMetrics.totalFuture}
          availableNowCount={futureMetrics.availableNowCount}
          upcomingCount={futureMetrics.upcomingCount}
          unscheduledCount={futureMetrics.unscheduledCount}
          isLoading={isLoading}
        />
      ) : isNotInterestedView ? (
        <NotInterestedKpiGrid
          totalNotInterested={notInterestedMetrics.totalNotInterested}
          highPriorityCount={notInterestedMetrics.highPriorityCount}
          recentCount={notInterestedMetrics.recentCount}
          isLoading={isLoading}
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
        />
      ) : (
        <LeadsKpiGrid
          total={kpis.total}
          contactedLeads={kpis.contactedLeads}
          followUpsDue={kpis.followUpsDue}
          converted={kpis.converted}
          isLoading={isLoading}
        />
      )}

      {isFutureView && futureMetrics.availableNowLeads.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/35 bg-success/10 px-4 py-3 text-xs">
          <div className="flex items-start gap-2.5">
            <BellRing className="mt-0.5 size-4 shrink-0 text-success" />
            <div>
              <p className="font-semibold text-foreground">
                Future Lead Available to Talk Now (
                {futureMetrics.availableNowLeads.length})
              </p>
              <p className="text-muted-foreground">
                {futureMetrics.availableNowLeads
                  .map(
                    (item) =>
                      `${item.businessName} (${item.futureContactDate})`,
                  )
                  .join(" · ")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {futureMetrics.availableNowLeads.slice(0, 2).map((item) => (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setCallTargetLead(item)}
                className="h-7 bg-surface px-2.5 text-xs"
              >
                Call {item.businessName}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {isConvertedView && convertedMetrics.pendingQuotationLeads.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-xs">
          <div className="flex items-start gap-2.5">
            <FileText className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-foreground">
                Quotation Details Pending ({convertedMetrics.pendingQuotationLeads.length})
              </p>
              <p className="text-muted-foreground">
                Add quotation and payment schedule details for{" "}
                {convertedMetrics.pendingQuotationLeads
                  .map((item) => item.businessName)
                  .join(" · ")}{" "}
                to move into Client Management.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {convertedMetrics.pendingQuotationLeads.slice(0, 2).map((item) => (
              <Button
                key={item.id}
                type="button"
                size="sm"
                onClick={() => triggerConvertedClientBillingSetup(item)}
                className="h-8 gap-1.5 px-3 text-xs"
              >
                <FileText className="size-3.5" />
                <span>Add Quotation · {item.businessName}</span>
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {can("leads", "CREATE") ? (
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            Showing <strong className="text-foreground">{displayedLeads.length}</strong> leads
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingLead(null);
              setFormOpen(true);
            }}
            className="h-9 gap-1.5 shadow-xs"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New Lead</span>
          </Button>
        </div>
      ) : null}

      <LeadsToolbar
        filters={filters}
        employees={employees}
        locationOptions={locationOptions}
        allowedStatuses={initialStatuses}
        dueFilterLabel={dueFilterConfig?.label}
        dueFilterOptions={dueFilterConfig?.options}
        selectedDueFilters={dueFilters}
        onDueFiltersChange={setDueFilters}
        onFiltersChange={setFilters}
        onResetFilters={handleResetAllFilters}
      />

      <LeadsBulkActionsBar
        selectedCount={isLeadGenerator ? 0 : selectedIds.length}
        onBulkAssign={() => setAssignmentTargets(selectedLeads)}
        onExportSelected={() => handleExport(selectedLeads, "selected")}
        onBulkDelete={
          isAllLeadsView && can("leads", "DELETE")
            ? () => setDeleteTargetLeads(selectedLeads)
            : undefined
        }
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
        onEditLead={
          can("leads", "EDIT") && !isLeadGenerator
            ? (lead) => {
                setEditingLead(lead);
                setFormOpen(true);
              }
            : undefined
        }
        onAssignLead={
          can("leads", "ASSIGN")
            ? (lead) => setAssignmentTargets([lead])
            : undefined
        }
        onLogCall={
          isMeetingsView || !can("calls", "CREATE")
            ? undefined
            : (lead) => setCallTargetLead(lead)
        }
        statusActionLabel={isMeetingsView ? "Update" : "Change Status"}
        onChangeStatus={
          can("leads", "EDIT") && !isLeadGenerator
            ? (lead) => {
                if (isMeetingsView) {
                  setMeetingUpdateTargetLead(lead);
                } else {
                  setStatusTargetLead(lead);
                }
              }
            : undefined
        }
        clientByLeadId={isConvertedView ? clientByLeadId : undefined}
        onAddQuotationToClient={
          isConvertedView
            ? (lead) => triggerConvertedClientBillingSetup(lead)
            : undefined
        }
        onDeleteLead={
          isAllLeadsView && can("leads", "DELETE")
            ? (lead) => setDeleteTargetLeads([lead])
            : undefined
        }
        onResetFilters={handleResetAllFilters}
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
        onAssign={(leadIds, employeeId, note, supportingEmployeeIds) => {
          assignLeads(leadIds, employeeId, note, supportingEmployeeIds);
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

      <MeetingUpdateDialog
        open={meetingUpdateTargetLead !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setMeetingUpdateTargetLead(null);
          }
        }}
        lead={meetingUpdateTargetLead}
        followUps={followUps}
        meetings={meetings}
        onCompleteToConverted={(values) => {
          changeLeadStatus(values);
          setActiveLeadId(null);
        }}
        onCancelMeetingChangeStatus={(values) => {
          changeLeadStatus(values, { cancelExistingMeetings: true });
          if (values.status !== "MEETING_SCHEDULED") {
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
        onLogCall={isMeetingsView ? undefined : (lead) => setCallTargetLead(lead)}
        statusActionLabel={isMeetingsView ? "Update" : "Change Status"}
        onChangeStatus={(lead) => {
          if (isMeetingsView) {
            setMeetingUpdateTargetLead(lead);
          } else {
            setStatusTargetLead(lead);
          }
        }}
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
        linkedClient={activeLead ? (clientByLeadId.get(activeLead.id) ?? null) : null}
        onAddQuotationToClient={(lead) =>
          triggerConvertedClientBillingSetup(lead)
        }
        onDeleteLead={
          isAllLeadsView ? (lead) => setDeleteTargetLeads([lead]) : undefined
        }
      />

      <ConfirmDialog
        open={deleteTargetLeads.length > 0}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDeleteTargetLeads([]);
          }
        }}
        variant="danger"
        title={
          deleteTargetLeads.length === 1
            ? `Delete "${deleteTargetLeads[0]?.businessName}"?`
            : `Delete ${deleteTargetLeads.length} selected leads?`
        }
        description="Deleted leads move to Deleted History and remain recoverable for 7 days before automatic removal."
        confirmLabel={
          deleteTargetLeads.length === 1 ? "Delete Lead" : "Delete Selected"
        }
        onConfirm={() => {
          const ids = deleteTargetLeads.map((item) => item.id);
          if (ids.length === 0) {
            return;
          }
          deleteLeads(ids);
          if (activeLeadId && ids.includes(activeLeadId)) {
            setActiveLeadId(null);
          }
          setRowSelection((prev) => {
            const next = { ...prev };
            for (const id of ids) {
              delete next[id];
            }
            return next;
          });
          setDeleteTargetLeads([]);
        }}
      />
    </div>
  );
}
