"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { initialEmployeeRecords } from "@/data/employees";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import { useLeadsManagement } from "@/features/leads/hooks/use-leads-management";
import { formatLeadLocation } from "@/features/leads/utils/lead-helpers";
import { formatDate } from "@/lib/formatters";
import { EMPLOYEES_WORKSPACE_KEY } from "@/lib/workspace-keys";
import type { CallHistoryEnrichedRow } from "../types/call-history.types";
import {
  buildEmployeeCallStats,
  computeCallHistoryOverviewStats,
  enrichCallRecords,
  extractLeadEmail,
} from "../utils/call-history.utils";

const emptySubscribe = () => () => { };

export interface UseCallHistoryOptions {
  readonly onlyNewLeads?: boolean;
}

export function useCallHistory({
  onlyNewLeads = false,
}: UseCallHistoryOptions = {}) {
  const queryClient = useQueryClient();
  const leadsMgmt = useLeadsManagement();

  const referenceDate = useSyncExternalStore(
    emptySubscribe,
    () => new Date().toISOString().slice(0, 10),
    () => "2026-11-12",
  );

  const { data: employees = initialEmployeeRecords } = useQuery({
    queryKey: EMPLOYEES_WORKSPACE_KEY,
    queryFn: () =>
      queryClient.getQueryData<readonly EmployeeRecord[]>(
        EMPLOYEES_WORKSPACE_KEY,
      ) ?? initialEmployeeRecords,
    staleTime: Infinity,
  });

  const allEnrichedCalls = useMemo(
    () =>
      enrichCallRecords(
        leadsMgmt.calls,
        leadsMgmt.leads,
        employees,
        leadsMgmt.followUps,
        leadsMgmt.meetings,
        referenceDate,
      ),
    [
      employees,
      leadsMgmt.calls,
      leadsMgmt.followUps,
      leadsMgmt.leads,
      leadsMgmt.meetings,
      referenceDate,
    ],
  );

  // New leads without logged calls appear in the queue awaiting their initial call
  const newLeadRows = useMemo(() => {
    const calledLeadIds = new Set(allEnrichedCalls.map((row) => row.call.leadId));
    const employeeMap = new Map(employees.map((emp) => [emp.id, emp]));
    return leadsMgmt.leads
      .filter((lead) => lead.status === "NEW" && !calledLeadIds.has(lead.id))
      .map((lead): CallHistoryEnrichedRow => {
        const emp = employeeMap.get(lead.assignedEmployeeId ?? "") ?? null;
        return {
          call: {
            id: `QUEUE-${lead.id}`,
            leadId: lead.id,
            calledAt: lead.createdAt,
            employeeId: lead.assignedEmployeeId ?? employees[0]?.id ?? "",
            outcome: "NEW",
            previousStatus: "NEW",
            durationMinutes: 0,
            notes:
              lead.description ||
              "New lead registered. Ready for initial call in Call Management.",
            createdAt: lead.createdAt,
          },
          lead,
          customerName: lead.contactPerson || "Owner / Manager",
          companyName: lead.businessName,
          phoneNumber: lead.phone,
          customerEmail: extractLeadEmail(lead),
          locationLabel: formatLeadLocation(lead),
          employee: emp,
          employeeName: emp?.name ?? "Unassigned Rep",
          employeeRole: emp?.designation ?? "Sales Rep",
          employeeActive: emp ? emp.status === "ACTIVE" : true,
          callDateIso: lead.createdAt.slice(0, 10),
          callDateLabel: formatDate(lead.createdAt, "MMM d, yyyy"),
          callTimeLabel: formatDate(lead.createdAt, "h:mm a"),
          isConnected: false,
          linkedFollowUp: null,
          followUpStatus: null,
          followUpDateLabel: null,
          linkedMeeting: null,
          previousCallsForLead: [],
          latestLeadCallId: undefined,
        };
      });
  }, [allEnrichedCalls, employees, leadsMgmt.leads]);

  // In Call Management (onlyNewLeads), show only uncalled NEW leads; once called or updated, they move out.
  const enrichedCalls = useMemo(() => {
    const source = onlyNewLeads
      ? newLeadRows
      : [...newLeadRows, ...allEnrichedCalls];
    return [...source].sort((a, b) =>
      b.call.calledAt.localeCompare(a.call.calledAt),
    );
  }, [allEnrichedCalls, newLeadRows, onlyNewLeads]);

  const analyticsSource = onlyNewLeads ? allEnrichedCalls : enrichedCalls;

  const overviewStats = useMemo(
    () =>
      computeCallHistoryOverviewStats(
        analyticsSource,
        referenceDate,
        leadsMgmt.followUps.length,
        leadsMgmt.followUps.filter((fu) => fu.status === "PENDING").length,
      ),
    [analyticsSource, leadsMgmt.followUps, referenceDate],
  );

  const employeeCallStats = useMemo(
    () => buildEmployeeCallStats(employees, analyticsSource),
    [analyticsSource, employees],
  );

  return {
    calls: leadsMgmt.calls,
    enrichedCalls,
    callLogRows: allEnrichedCalls,
    newLeadsCount: newLeadRows.length,
    leads: leadsMgmt.leads,
    employees,
    leadEmployees: leadsMgmt.employees,
    followUps: leadsMgmt.followUps,
    meetings: leadsMgmt.meetings,
    timeline: leadsMgmt.timeline,
    overviewStats,
    employeeCallStats,
    referenceDate,
    isLoading: leadsMgmt.isLoading,
    updateLead: leadsMgmt.updateLead,
    assignLeads: leadsMgmt.assignLeads,
    logCallActivity: leadsMgmt.logCallActivity,
    changeLeadStatus: leadsMgmt.changeLeadStatus,
  };
}

