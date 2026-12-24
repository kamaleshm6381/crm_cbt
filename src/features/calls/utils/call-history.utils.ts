import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isValid,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import type {
  LeadCallRecord,
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
  LeadStatus,
} from "@/features/leads/types/lead.types";
import {
  formatLeadLocation,
  LEAD_STATUS_LABELS,
} from "@/features/leads/utils/lead-helpers";
import { escapeCsvCell } from "@/lib/csv";
import { formatDate, getInitials } from "@/lib/formatters";
import type {
  CallAnalyticsDateFilter,
  CallDailyTrendPoint,
  CallDurationBucket,
  CallHistoryEnrichedRow,
  CallHistoryFilterState,
  CallHistoryOverviewStats,
  CallOutcomeChartPoint,
  EffectiveFollowUpStatus,
  EmployeeCallStatRow,
} from "../types/call-history.types";

const OUTCOME_CHART_COLORS: Record<LeadStatus, string> = {
  NEW: "#4BA3FF",
  ASSIGNED: "#38BDF8",
  CONTACTED: "#60A5FA",
  IN_PROGRESS: "#6366F1",
  INTERESTED: "#8B5CF6",
  FOLLOW_UP: "#FF9F7F",
  FOLLOW_UP_REQUIRED: "#F59E0B",
  MEETING_REQUESTED: "#14B8A6",
  MEETING_SCHEDULED: "#6C5DD3",
  PROPOSAL_REQUIRED: "#7C3AED",
  NEGOTIATION_IN_PROGRESS: "#EA580C",
  CONVERSION_REQUESTED: "#34D399",
  LOST_REQUESTED: "#FB7185",
  NOT_INTERESTED: "#808191",
  IN_FUTURE: "#A78BFA",
  CONVERTED: "#10B981",
  LOST: "#F43F5E",
  WRONG_NUMBER: "#EF4444",
};

export const CALL_OUTCOME_ORDER: readonly LeadStatus[] = [
  "NEW",
  "ASSIGNED",
  "CONTACTED",
  "IN_PROGRESS",
  "INTERESTED",
  "FOLLOW_UP",
  "FOLLOW_UP_REQUIRED",
  "MEETING_REQUESTED",
  "MEETING_SCHEDULED",
  "PROPOSAL_REQUIRED",
  "NEGOTIATION_IN_PROGRESS",
  "CONVERSION_REQUESTED",
  "CONVERTED",
  "IN_FUTURE",
  "NOT_INTERESTED",
  "LOST_REQUESTED",
  "LOST",
  "WRONG_NUMBER",
];

export function isCallConnected(call: Pick<LeadCallRecord, "outcome">): boolean {
  return call.outcome !== "WRONG_NUMBER";
}

export function formatCallDurationLabel(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) {
    return `${safe}m`;
  }
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function getEffectiveFollowUpStatus(
  followUp: LeadFollowUpRecord,
  referenceDateStr: string,
): EffectiveFollowUpStatus {
  if (followUp.status !== "PENDING") {
    return followUp.status;
  }
  if (followUp.followUpDate < referenceDateStr) {
    return "OVERDUE";
  }
  return "PENDING";
}

export function extractLeadEmail(lead: LeadRecord | null): string {
  if (!lead) {
    return "Not provided";
  }
  const maybeRecord = lead as LeadRecord & { readonly email?: string };
  return maybeRecord.email?.trim() || "Not provided";
}

export function matchesDurationBucket(
  durationMinutes: number,
  bucket: CallDurationBucket,
): boolean {
  switch (bucket) {
    case "all":
      return true;
    case "short":
      return durationMinutes <= 5;
    case "medium":
      return durationMinutes >= 6 && durationMinutes <= 15;
    case "long":
      return durationMinutes > 15;
  }
}

export function enrichCallRecords(
  calls: readonly LeadCallRecord[],
  leads: readonly LeadRecord[],
  employees: readonly EmployeeRecord[],
  followUps: readonly LeadFollowUpRecord[],
  meetings: readonly LeadMeetingRecord[],
  referenceDateStr: string,
): readonly CallHistoryEnrichedRow[] {
  const leadMap = new Map(leads.map((lead) => [lead.id, lead]));
  const employeeMap = new Map(employees.map((emp) => [emp.id, emp]));
  const followUpById = new Map(followUps.map((fu) => [fu.id, fu]));
  const followUpBySourceCall = new Map<string, LeadFollowUpRecord>();
  for (const fu of followUps) {
    if (fu.sourceCallId && !followUpBySourceCall.has(fu.sourceCallId)) {
      followUpBySourceCall.set(fu.sourceCallId, fu);
    }
  }

  const meetingById = new Map(meetings.map((mtg) => [mtg.id, mtg]));
  const meetingBySourceCall = new Map<string, LeadMeetingRecord>();
  for (const mtg of meetings) {
    if (mtg.sourceCallId && !meetingBySourceCall.has(mtg.sourceCallId)) {
      meetingBySourceCall.set(mtg.sourceCallId, mtg);
    }
  }

  const callsByLead = new Map<string, LeadCallRecord[]>();
  for (const call of calls) {
    const bucket = callsByLead.get(call.leadId) ?? [];
    bucket.push(call);
    callsByLead.set(call.leadId, bucket);
  }
  for (const bucket of callsByLead.values()) {
    bucket.sort((a, b) => b.calledAt.localeCompare(a.calledAt));
  }

  const sortedCalls = [...calls].sort((a, b) =>
    b.calledAt.localeCompare(a.calledAt),
  );

  return sortedCalls.map((call) => {
    const lead = leadMap.get(call.leadId) ?? null;
    const employee = employeeMap.get(call.employeeId) ?? null;
    const linkedFollowUp =
      (call.followUpId ? followUpById.get(call.followUpId) : undefined) ??
      followUpBySourceCall.get(call.id) ??
      null;
    const linkedMeeting =
      (call.meetingId ? meetingById.get(call.meetingId) : undefined) ??
      meetingBySourceCall.get(call.id) ??
      null;

    const leadCalls = callsByLead.get(call.leadId) ?? [];
    const previousCallsForLead = leadCalls.filter((item) => item.id !== call.id);
    const callDateIso = call.calledAt.slice(0, 10);

    const followUpStatus = linkedFollowUp
      ? getEffectiveFollowUpStatus(linkedFollowUp, referenceDateStr)
      : null;

    const followUpDateLabel = linkedFollowUp
      ? `${formatDate(linkedFollowUp.followUpDate, "MMM d, yyyy")} · ${linkedFollowUp.followUpTime}`
      : call.outcome === "FOLLOW_UP" && call.scheduledDate
        ? `${formatDate(call.scheduledDate, "MMM d, yyyy")}${call.scheduledTime ? ` · ${call.scheduledTime}` : ""}`
        : null;

    return {
      call,
      lead,
      customerName: lead?.contactPerson ?? "Unknown Customer",
      companyName: lead?.businessName ?? `Lead ${call.leadId}`,
      phoneNumber: lead?.phone ?? "N/A",
      customerEmail: extractLeadEmail(lead),
      locationLabel: lead ? formatLeadLocation(lead) : "Not specified",
      employee,
      employeeName: employee?.name ?? "Unassigned Employee",
      employeeRole: employee?.designation ?? "Sales Rep",
      employeeActive: employee ? employee.status === "ACTIVE" : true,
      callDateIso,
      callDateLabel: formatDate(call.calledAt, "MMM d, yyyy"),
      callTimeLabel: formatDate(call.calledAt, "h:mm a"),
      isConnected: isCallConnected(call),
      linkedFollowUp,
      followUpStatus,
      followUpDateLabel,
      linkedMeeting,
      previousCallsForLead,
      latestLeadCallId: lead?.latestCallId ?? leadCalls[0]?.id,
    };
  });
}

export function filterEnrichedCalls(
  rows: readonly CallHistoryEnrichedRow[],
  filters: CallHistoryFilterState,
): readonly CallHistoryEnrichedRow[] {
  const query = filters.search.trim().toLowerCase();

  return rows.filter((row) => {
    if (query) {
      const haystack = [
        row.call.id,
        row.call.leadId,
        row.customerName,
        row.companyName,
        row.phoneNumber,
        row.lead?.alternatePhone ?? "",
        row.employeeName,
        row.call.notes,
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(query)) {
        return false;
      }
    }

    if (filters.employeeId && row.call.employeeId !== filters.employeeId) {
      return false;
    }

    if (
      filters.outcomes.length > 0 &&
      !filters.outcomes.includes(row.call.outcome)
    ) {
      return false;
    }

    if (
      !matchesDurationBucket(row.call.durationMinutes, filters.duration)
    ) {
      return false;
    }

    if (
      filters.leadSource !== "all" &&
      row.lead?.source !== filters.leadSource
    ) {
      return false;
    }

    if (
      filters.priorities.length > 0 &&
      (!row.lead || !filters.priorities.includes(row.lead.priority))
    ) {
      return false;
    }

    if (filters.assignment === "assigned" && !row.lead?.assignedEmployeeId) {
      return false;
    }

    if (filters.assignment === "unassigned" && Boolean(row.lead?.assignedEmployeeId)) {
      return false;
    }

    const hasFollowUp =
      Boolean(row.linkedFollowUp) || row.call.outcome === "FOLLOW_UP";
    if (filters.followUpRequired === "yes" && !hasFollowUp) {
      return false;
    }
    if (filters.followUpRequired === "no" && hasFollowUp) {
      return false;
    }

    if (filters.dateFrom && row.callDateIso < filters.dateFrom) {
      return false;
    }

    if (filters.dateTo && row.callDateIso > filters.dateTo) {
      return false;
    }

    return true;
  });
}

export function computeCallHistoryOverviewStats(
  rows: readonly CallHistoryEnrichedRow[],
  referenceDateStr: string,
  totalFollowUpsCount?: number,
  pendingFollowUpsOverride?: number,
): CallHistoryOverviewStats {
  const totalCalls = rows.length;
  const todayCalls = rows.filter(
    (row) => row.callDateIso === referenceDateStr,
  ).length;
  const connectedCalls = rows.filter((row) => row.isConnected).length;
  const notAnsweredCalls = totalCalls - connectedCalls;

  const followUpRows = rows.filter(
    (row) => Boolean(row.linkedFollowUp) || row.call.outcome === "FOLLOW_UP",
  );
  const followUpsGenerated =
    totalFollowUpsCount !== undefined
      ? totalFollowUpsCount
      : followUpRows.length;
  const pendingFollowUpsCount =
    pendingFollowUpsOverride !== undefined
      ? pendingFollowUpsOverride
      : followUpRows.filter((row) => row.followUpStatus === "PENDING").length;
  const overdueFollowUpsCount = followUpRows.filter(
    (row) => row.followUpStatus === "OVERDUE",
  ).length;

  const convertedLeadIds = new Set(
    rows
      .filter((row) => row.call.outcome === "CONVERTED")
      .map((row) => row.call.leadId),
  );
  const convertedLeadsCount = convertedLeadIds.size;

  const totalMinutes = rows.reduce(
    (sum, row) => sum + row.call.durationMinutes,
    0,
  );
  const averageDurationMinutes =
    totalCalls > 0 ? Math.round((totalMinutes / totalCalls) * 10) / 10 : 0;

  const connectionRatePct =
    totalCalls > 0 ? Math.round((connectedCalls / totalCalls) * 1000) / 10 : 0;

  const conversionRatePct =
    totalCalls > 0
      ? Math.round((convertedLeadsCount / totalCalls) * 1000) / 10
      : 0;

  return {
    totalCalls,
    todayCalls,
    connectedCalls,
    notAnsweredCalls,
    followUpsGenerated,
    pendingFollowUpsCount,
    overdueFollowUpsCount,
    convertedLeadsCount,
    conversionRatePct,
    connectionRatePct,
    averageDurationMinutes,
  };
}

export function isCallDateInAnalyticsRange(
  calledAt: string,
  filter: CallAnalyticsDateFilter,
  referenceDateStr: string,
): boolean {
  const parsed = parseISO(calledAt);
  if (!isValid(parsed)) {
    return false;
  }

  const refDate = parseISO(`${referenceDateStr}T12:00:00`);
  const validRef = isValid(refDate) ? refDate : new Date();

  switch (filter.preset) {
    case "today":
      return isSameDay(parsed, validRef);
    case "this_week":
      return isWithinInterval(parsed, {
        start: startOfWeek(validRef, { weekStartsOn: 1 }),
        end: endOfWeek(validRef, { weekStartsOn: 1 }),
      });
    case "this_month":
      return isSameMonth(parsed, validRef);
    case "last_month": {
      const prevMonth = subMonths(validRef, 1);
      return isWithinInterval(parsed, {
        start: startOfMonth(prevMonth),
        end: endOfMonth(prevMonth),
      });
    }
    case "custom": {
      if (!filter.customFrom || !filter.customTo) {
        return true;
      }
      const from = parseISO(filter.customFrom);
      const to = parseISO(filter.customTo);
      if (!isValid(from) || !isValid(to) || from > to) {
        return true;
      }
      return isWithinInterval(parsed, {
        start: startOfDay(from),
        end: endOfDay(to),
      });
    }
  }
}

export function buildDailyCallTrendSeries(
  rows: readonly CallHistoryEnrichedRow[],
): readonly CallDailyTrendPoint[] {
  const byDate = new Map<
    string,
    {
      totalCalls: number;
      connectedCalls: number;
      notAnsweredCalls: number;
      followUpsGenerated: number;
    }
  >();

  for (const row of rows) {
    const current = byDate.get(row.callDateIso) ?? {
      totalCalls: 0,
      connectedCalls: 0,
      notAnsweredCalls: 0,
      followUpsGenerated: 0,
    };

    current.totalCalls += 1;
    if (row.isConnected) {
      current.connectedCalls += 1;
    } else {
      current.notAnsweredCalls += 1;
    }
    if (row.linkedFollowUp || row.call.outcome === "FOLLOW_UP") {
      current.followUpsGenerated += 1;
    }
    byDate.set(row.callDateIso, current);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, counts]) => {
      const parsed = parseISO(`${dateKey}T12:00:00`);
      const dateLabel = isValid(parsed) ? format(parsed, "MMM d") : dateKey;
      return {
        dateKey,
        dateLabel,
        ...counts,
      };
    });
}

export function buildCallOutcomeDistribution(
  rows: readonly CallHistoryEnrichedRow[],
): readonly CallOutcomeChartPoint[] {
  const total = rows.length;
  const counts = new Map<LeadStatus, number>();
  for (const status of CALL_OUTCOME_ORDER) {
    counts.set(status, 0);
  }

  for (const row of rows) {
    counts.set(row.call.outcome, (counts.get(row.call.outcome) ?? 0) + 1);
  }

  return CALL_OUTCOME_ORDER.filter(
    (status) => status !== "NEW" || (counts.get("NEW") ?? 0) > 0,
  ).map((outcome) => {
    const count = counts.get(outcome) ?? 0;
    return {
      outcome,
      label: LEAD_STATUS_LABELS[outcome],
      count,
      percentage: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
      fill: OUTCOME_CHART_COLORS[outcome],
    };
  });
}

export function buildEmployeeCallStats(
  employees: readonly EmployeeRecord[],
  rows: readonly CallHistoryEnrichedRow[],
): readonly EmployeeCallStatRow[] {
  return employees.map((emp) => {
    const empRows = rows.filter((row) => row.call.employeeId === emp.id);
    const totalCalls = empRows.length;
    const connectedCalls = empRows.filter((row) => row.isConnected).length;
    const notAnsweredCalls = totalCalls - connectedCalls;
    const followUpsGenerated = empRows.filter(
      (row) => Boolean(row.linkedFollowUp) || row.call.outcome === "FOLLOW_UP",
    ).length;
    const meetingsScheduled = empRows.filter(
      (row) =>
        Boolean(row.linkedMeeting) ||
        row.call.outcome === "MEETING_SCHEDULED",
    ).length;
    const convertedLeadIds = new Set(
      empRows
        .filter((row) => row.call.outcome === "CONVERTED")
        .map((row) => row.call.leadId),
    );
    const convertedLeads = convertedLeadIds.size;

    const durationSum = empRows.reduce(
      (sum, row) => sum + row.call.durationMinutes,
      0,
    );
    const avgDurationMinutes =
      totalCalls > 0 ? Math.round((durationSum / totalCalls) * 10) / 10 : 0;
    const connectionRatePct =
      totalCalls > 0
        ? Math.round((connectedCalls / totalCalls) * 1000) / 10
        : 0;

    return {
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.name,
      designation: emp.designation,
      initials: emp.initials || getInitials(emp.name),
      active: emp.status === "ACTIVE",
      totalCalls,
      connectedCalls,
      notAnsweredCalls,
      followUpsGenerated,
      meetingsScheduled,
      convertedLeads,
      avgDurationMinutes,
      connectionRatePct,
    };
  });
}

export function buildCallsCsv(rows: readonly CallHistoryEnrichedRow[]): string {
  const headers = [
    "Call ID",
    "Lead ID",
    "Customer Name",
    "Company Name",
    "Phone Number",
    "Lead Source",
    "Employee Name",
    "Call Date",
    "Call Time",
    "Call Outcome",
    "Call Duration (min)",
    "Follow-up Date",
    "Follow-up Status",
    "Call Notes",
  ];

  const csvRows = rows.map((row) =>
    [
      row.call.id,
      row.call.leadId,
      row.customerName,
      row.companyName,
      row.phoneNumber,
      row.lead?.source ?? "",
      row.employeeName,
      row.callDateLabel,
      row.callTimeLabel,
      row.call.outcome,
      String(row.call.durationMinutes),
      row.followUpDateLabel ?? "",
      row.followUpStatus ?? "",
      row.call.notes,
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  return [headers.join(","), ...csvRows].join("\r\n");
}
