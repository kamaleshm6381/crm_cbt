import {
  endOfDay,
  endOfWeek,
  isSameDay,
  isSameMonth,
  isValid,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfWeek,
} from "date-fns";
import type { EmployeePerformanceRow } from "@/features/dashboard/types/dashboard.types";
import type {
  LeadCallRecord,
  LeadEmployee,
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
  LeadTimelineEvent,
} from "@/features/leads/types/lead.types";
import { escapeCsvCell } from "@/lib/csv";
import { formatDate, getInitials } from "@/lib/formatters";
import type {
  EmployeeActivityItem,
  EmployeeDesignation,
  EmployeeEnrichedRow,
  EmployeePerformanceDateFilter,
  EmployeePerformanceMetrics,
  EmployeeRecord,
} from "../types/employee.types";

const REFERENCE_ANCHOR_DATE = "2026-11-11";

export function toLeadEmployee(employee: EmployeeRecord): LeadEmployee {
  return {
    id: employee.id,
    name: employee.name,
    role: employee.designation,
    territory: employee.department,
    phone: employee.phone,
    initials: employee.initials || getInitials(employee.name),
    active: employee.status === "ACTIVE",
  };
}

export function generateNextEmployeeId(
  employees: readonly EmployeeRecord[],
): string {
  const maxNum = employees.reduce((max, emp) => {
    const num = Number(emp.id.replace(/\D+/g, ""));
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);
  return `emp-${maxNum + 1}`;
}

export function generateNextEmployeeCode(
  employees: readonly EmployeeRecord[],
): string {
  const maxNum = employees.reduce((max, emp) => {
    const num = Number(emp.employeeCode.replace(/\D+/g, ""));
    return Number.isFinite(num) && num > max ? num : max;
  }, 1000);
  return `EMP-${maxNum + 1}`;
}

export function parseReferenceDate(anchorIsoDate?: string): Date {
  const raw = anchorIsoDate ?? REFERENCE_ANCHOR_DATE;
  const parsed = parseISO(`${raw}T12:00:00`);
  return isValid(parsed) ? parsed : parseISO(`${REFERENCE_ANCHOR_DATE}T12:00:00`);
}

export function isTimestampInPerformanceRange(
  timestamp: string,
  filter?: EmployeePerformanceDateFilter,
  referenceDateStr?: string,
): boolean {
  if (!filter) {
    return true;
  }

  const parsed = parseISO(timestamp);
  if (!isValid(parsed)) {
    return false;
  }

  const refDate = parseReferenceDate(referenceDateStr);

  switch (filter.preset) {
    case "today":
      return isSameDay(parsed, refDate);
    case "this_week":
      return isWithinInterval(parsed, {
        start: startOfWeek(refDate, { weekStartsOn: 1 }),
        end: endOfWeek(refDate, { weekStartsOn: 1 }),
      });
    case "this_month":
      return isSameMonth(parsed, refDate);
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

function clampPct(actual: number, target: number): number {
  if (target <= 0) {
    return actual > 0 ? 100 : 0;
  }
  return Math.min(100, Math.round((actual / target) * 100));
}

export function computeEmployeePerformanceMetrics(
  employee: EmployeeRecord,
  leads: readonly LeadRecord[],
  calls: readonly LeadCallRecord[],
  followUps: readonly LeadFollowUpRecord[],
  meetings: readonly LeadMeetingRecord[],
  filter?: EmployeePerformanceDateFilter,
  referenceDateStr?: string,
): EmployeePerformanceMetrics {
  const employeeLeads = leads.filter(
    (lead) =>
      lead.assignedEmployeeId === employee.id &&
      isTimestampInPerformanceRange(lead.createdAt, filter, referenceDateStr),
  );

  const employeeCalls = calls.filter(
    (call) =>
      call.employeeId === employee.id &&
      isTimestampInPerformanceRange(call.calledAt, filter, referenceDateStr),
  );

  const employeeFollowUps = followUps.filter(
    (fu) =>
      fu.employeeId === employee.id &&
      isTimestampInPerformanceRange(
        `${fu.followUpDate}T09:00:00`,
        filter,
        referenceDateStr,
      ),
  );

  const employeeMeetings = meetings.filter(
    (mtg) =>
      mtg.employeeId === employee.id &&
      isTimestampInPerformanceRange(
        `${mtg.meetingDate}T09:00:00`,
        filter,
        referenceDateStr,
      ),
  );

  const contactedLeadIds = new Set<string>(
    employeeCalls.map((call) => call.leadId),
  );
  for (const lead of employeeLeads) {
    if (lead.status !== "NEW") {
      contactedLeadIds.add(lead.id);
    }
  }

  const assignedLeads = employeeLeads.length;
  const leadsContacted = contactedLeadIds.size;
  const totalCalls = employeeCalls.length;
  const callsCompleted = totalCalls;
  const connectedCalls = employeeCalls.filter(
    (call) => call.outcome !== "WRONG_NUMBER",
  ).length;
  const followUpsPending = employeeFollowUps.filter(
    (fu) => fu.status === "PENDING",
  ).length;
  const followUpsCompleted = employeeFollowUps.filter(
    (fu) => fu.status === "COMPLETED",
  ).length;
  const meetingsScheduled = employeeMeetings.filter(
    (mtg) => mtg.status === "SCHEDULED" || mtg.status === "RESCHEDULED",
  ).length;
  const meetingsCompleted = employeeMeetings.filter(
    (mtg) => mtg.status === "COMPLETED",
  ).length;

  const convertedLeads = employeeLeads.filter(
    (lead) => lead.status === "CONVERTED",
  ).length;
  const conversionRate =
    assignedLeads > 0
      ? Math.round((convertedLeads / assignedLeads) * 1000) / 10
      : 0;

  const leadTargetPct = clampPct(assignedLeads, employee.monthlyLeadTarget);
  const callTargetPct = clampPct(callsCompleted, employee.monthlyCallTarget);
  const conversionTargetPct = clampPct(
    convertedLeads,
    employee.monthlyConversionTarget,
  );
  const meetingTargetPct = clampPct(
    meetingsScheduled + meetingsCompleted,
    employee.monthlyMeetingTarget,
  );

  const targetRatios = [
    leadTargetPct,
    callTargetPct,
    conversionTargetPct,
    ...(employee.monthlyMeetingTarget > 0 ? [meetingTargetPct] : []),
  ];
  const overallTargetPct = Math.round(
    targetRatios.reduce((sum, pct) => sum + pct, 0) /
      Math.max(targetRatios.length, 1),
  );

  return {
    employeeId: employee.id,
    assignedLeads,
    leadsContacted,
    totalCalls,
    callsCompleted,
    connectedCalls,
    followUpsPending,
    followUpsCompleted,
    meetingsScheduled,
    meetingsCompleted,
    convertedLeads,
    conversionRate,
    leadTargetPct,
    callTargetPct,
    conversionTargetPct,
    meetingTargetPct,
    overallTargetPct,
  };
}

export function buildEmployeeActivityHistory(
  employee: EmployeeRecord,
  leads: readonly LeadRecord[],
  calls: readonly LeadCallRecord[],
  followUps: readonly LeadFollowUpRecord[],
  meetings: readonly LeadMeetingRecord[],
  timeline: readonly LeadTimelineEvent[],
): readonly EmployeeActivityItem[] {
  const leadMap = new Map(leads.map((lead) => [lead.id, lead]));
  const items: EmployeeActivityItem[] = [];

  for (const call of calls) {
    if (call.employeeId !== employee.id) {
      continue;
    }
    const lead = leadMap.get(call.leadId);
    items.push({
      id: `act-call-${call.id}`,
      kind: "call",
      leadId: call.leadId,
      leadName: lead?.businessName ?? call.leadId,
      title: `Call logged · ${call.outcome} (${call.previousStatus} → ${call.outcome})`,
      description: `${call.durationMinutes}m — ${call.notes}`,
      timestamp: call.calledAt,
    });
  }

  for (const fu of followUps) {
    if (fu.employeeId !== employee.id) {
      continue;
    }
    const lead = leadMap.get(fu.leadId);
    items.push({
      id: `act-fu-${fu.id}`,
      kind: "follow_up",
      leadId: fu.leadId,
      leadName: lead?.businessName ?? fu.leadId,
      title: `Follow-up ${fu.status.toLowerCase()} · ${fu.title}`,
      description: `Scheduled ${fu.followUpDate} at ${fu.followUpTime}${fu.notes ? ` — ${fu.notes}` : ""}`,
      timestamp: fu.updatedAt,
    });
  }

  for (const mtg of meetings) {
    if (mtg.employeeId !== employee.id) {
      continue;
    }
    const lead = leadMap.get(mtg.leadId);
    items.push({
      id: `act-mtg-${mtg.id}`,
      kind: "meeting",
      leadId: mtg.leadId,
      leadName: lead?.businessName ?? mtg.leadId,
      title: `Meeting ${mtg.status.toLowerCase()} · ${mtg.title}`,
      description: `${mtg.meetingDate} at ${mtg.meetingTime}${mtg.location ? ` · ${mtg.location}` : ""}`,
      timestamp: mtg.updatedAt,
    });
  }

  for (const event of timeline) {
    if (event.type === "call_logged") {
      continue;
    }
    const lead = leadMap.get(event.leadId);
    const mentionsEmployee =
      event.actorName === employee.name ||
      event.title.includes(employee.name) ||
      (event.type === "assignment_changed" &&
        lead?.assignedEmployeeId === employee.id);
    if (!mentionsEmployee) {
      continue;
    }
    items.push({
      id: `act-tl-${event.id}`,
      kind: event.type === "assignment_changed" ? "assignment" : "status_change",
      leadId: event.leadId,
      leadName: lead?.businessName ?? event.leadId,
      title: event.title,
      description: event.description,
      timestamp: event.timestamp,
    });
  }

  return items.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

export function buildEmployeesCsv(rows: readonly EmployeeEnrichedRow[]): string {
  const headers = [
    "Employee ID",
    "Name",
    "Email",
    "Phone Number",
    "Designation",
    "Department",
    "Joining Date",
    "Status",
    "Assigned Leads",
    "Calls Completed",
    "Converted Leads",
    "Conversion Rate (%)",
    "Monthly Lead Target",
    "Monthly Call Target",
    "Monthly Conversion Target",
    "Monthly Meeting Target",
  ];

  const csvRows = rows.map(({ employee, metrics }) =>
    [
      employee.employeeCode,
      employee.name,
      employee.email,
      employee.phone,
      employee.designation,
      employee.department,
      formatDate(employee.joiningDate, "yyyy-MM-dd"),
      employee.status,
      String(metrics.assignedLeads),
      String(metrics.callsCompleted),
      String(metrics.convertedLeads),
      String(metrics.conversionRate),
      String(employee.monthlyLeadTarget),
      String(employee.monthlyCallTarget),
      String(employee.monthlyConversionTarget),
      String(employee.monthlyMeetingTarget),
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  return [headers.join(","), ...csvRows].join("\r\n");
}

export function getDesignationLabel(designation: EmployeeDesignation): string {
  return designation;
}

export function buildDashboardEmployeePerformanceRows(
  employees: readonly EmployeeRecord[],
  leads: readonly LeadRecord[],
  calls: readonly LeadCallRecord[],
  followUps: readonly LeadFollowUpRecord[],
  meetings: readonly LeadMeetingRecord[],
): readonly EmployeePerformanceRow[] {
  return employees.map((emp) => {
    const metrics = computeEmployeePerformanceMetrics(
      emp,
      leads,
      calls,
      followUps,
      meetings,
    );
    return {
      id: emp.id,
      name: emp.name,
      role: emp.designation,
      initials: emp.initials,
      assignedLeads: metrics.assignedLeads,
      callsCompleted: metrics.callsCompleted,
      followUpsCompleted: metrics.followUpsCompleted,
      convertedLeads: metrics.convertedLeads,
      conversionRate: metrics.conversionRate,
    };
  });
}

