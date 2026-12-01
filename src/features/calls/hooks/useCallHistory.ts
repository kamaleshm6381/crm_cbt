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

export function useCallHistory() {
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

  // New leads move directly to Call Management awaiting their initial call
  const newLeadRows = useMemo(() => {
    const employeeMap = new Map(employees.map((emp) => [emp.id, emp]));
    return leadsMgmt.leads
      .filter((lead) => lead.status === "NEW")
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
  }, [employees, leadsMgmt.leads]);

  // Call Management displays new leads directly, and further movement happens
  // ONLY once a call is completed (routed to Follow-up, Meeting, Not Interested, Invalid, or Converted)
  const enrichedCalls = useMemo(() => {
    const queuedLeadIds = new Set(newLeadRows.map((r) => r.call.leadId));

    const activeCallRows = allEnrichedCalls.filter((row) => {
      if (queuedLeadIds.has(row.call.leadId)) {
        return false;
      }
      // Once a call was done and moved the lead to its destination category, exclude it from Call Management
      if (
        row.call.outcome === "FOLLOW_UP" ||
        row.call.outcome === "MEETING_SCHEDULED" ||
        row.call.outcome === "NOT_INTERESTED" ||
        row.call.outcome === "IN_FUTURE" ||
        row.call.outcome === "WRONG_NUMBER" ||
        row.call.outcome === "CONVERTED"
      ) {
        return false;
      }
      if (
        row.lead &&
        (row.lead.status === "FOLLOW_UP" ||
          row.lead.status === "MEETING_SCHEDULED" ||
          row.lead.status === "NOT_INTERESTED" ||
          row.lead.status === "IN_FUTURE" ||
          row.lead.status === "WRONG_NUMBER" ||
          row.lead.status === "CONVERTED")
      ) {
        return false;
      }
      return true;
    });

    return [...newLeadRows, ...activeCallRows].sort((a, b) =>
      b.call.calledAt.localeCompare(a.call.calledAt),
    );
  }, [allEnrichedCalls, newLeadRows]);

  const overviewStats = useMemo(
    () =>
      computeCallHistoryOverviewStats(
        enrichedCalls,
        referenceDate,
        leadsMgmt.followUps.length,
        leadsMgmt.followUps.filter((fu) => fu.status === "PENDING").length,
      ),
    [enrichedCalls, leadsMgmt.followUps, referenceDate],
  );

  const employeeCallStats = useMemo(
    () => buildEmployeeCallStats(employees, enrichedCalls),
    [employees, enrichedCalls],
  );

  return {
    calls: leadsMgmt.calls,
    enrichedCalls,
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
    logCallActivity: leadsMgmt.logCallActivity,
    changeLeadStatus: leadsMgmt.changeLeadStatus,
  };
}

