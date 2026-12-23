import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import type {
  LeadCallRecord,
  LeadFollowUpHistoryEntry,
  LeadFollowUpRecord,
  LeadRecord,
} from "@/features/leads/types/lead.types";
import { formatLeadLocation } from "@/features/leads/utils/lead-helpers";
import { formatDate, getInitials } from "@/lib/formatters";
import type {
  EmployeeFollowUpSummaryRow,
  FollowUpCalendarDayCell,
  FollowUpComputedStatus,
  FollowUpEnrichedRow,
  FollowUpFilterState,
  FollowUpOverviewStats,
  FollowUpPriority,
} from "../types/follow-up.types";

export interface LocalDateTimeClock {
  readonly dateStr: string;
  readonly timeStr: string;
}

export const SSR_DEFAULT_LOCAL_CLOCK: LocalDateTimeClock = {
  dateStr: "2026-11-12",
  timeStr: "10:45",
};

export function getCurrentLocalDateTimeClock(
  now: Date = new Date(),
): LocalDateTimeClock {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const mins = String(now.getMinutes()).padStart(2, "0");
  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hours}:${mins}`,
  };
}

export function computeFollowUpStatus(
  followUp: Pick<LeadFollowUpRecord, "status" | "followUpDate" | "followUpTime">,
  clock: LocalDateTimeClock,
): FollowUpComputedStatus {
  if (followUp.status === "COMPLETED") {
    return "COMPLETED";
  }
  if (followUp.status === "CANCELLED") {
    return "CANCELLED";
  }
  if (
    followUp.followUpDate < clock.dateStr ||
    (followUp.followUpDate === clock.dateStr &&
      followUp.followUpTime < clock.timeStr)
  ) {
    return "OVERDUE";
  }
  return "PENDING";
}

export function resolveFollowUpPriority(
  followUp: Pick<LeadFollowUpRecord, "priority">,
  lead: LeadRecord | null,
): FollowUpPriority {
  if (followUp.priority) {
    return followUp.priority;
  }
  if (!lead) {
    return "MEDIUM";
  }
  switch (lead.priority) {
    case "Urgent":
    case "High":
      return "HIGH";
    case "Low":
      return "LOW";
    default:
      return "MEDIUM";
  }
}

export function extractCustomerEmail(lead: LeadRecord | null): string {
  if (!lead) {
    return "Not provided";
  }
  const maybeRecord = lead as LeadRecord & { readonly email?: string };
  return maybeRecord.email?.trim() || "Not provided";
}

function buildEffectiveHistory(
  followUp: LeadFollowUpRecord,
  employeeName: string,
): readonly LeadFollowUpHistoryEntry[] {
  if (followUp.history && followUp.history.length > 0) {
    return [...followUp.history].sort((a, b) =>
      b.timestamp.localeCompare(a.timestamp),
    );
  }

  const entries: LeadFollowUpHistoryEntry[] = [
    {
      id: `${followUp.id}-hist-created`,
      action: "CREATED",
      summary: followUp.sourceCallId
        ? `Scheduled from call ${followUp.sourceCallId} for ${followUp.followUpDate} at ${followUp.followUpTime}.`
        : `Scheduled for ${followUp.followUpDate} at ${followUp.followUpTime}.`,
      actorName: employeeName,
      timestamp: followUp.createdAt,
    },
  ];

  if (followUp.updatedAt && followUp.updatedAt !== followUp.createdAt) {
    entries.unshift({
      id: `${followUp.id}-hist-status`,
      action:
        followUp.status === "COMPLETED"
          ? "COMPLETED"
          : followUp.status === "CANCELLED"
            ? "CANCELLED"
            : "UPDATED",
      summary:
        followUp.status === "COMPLETED"
          ? "Marked follow-up completed."
          : followUp.status === "CANCELLED"
            ? "Marked follow-up cancelled."
            : "Follow-up details updated.",
      actorName: employeeName,
      timestamp: followUp.updatedAt,
    });
  }

  return entries;
}

export function enrichFollowUps(
  followUps: readonly LeadFollowUpRecord[],
  leads: readonly LeadRecord[],
  employees: readonly EmployeeRecord[],
  calls: readonly LeadCallRecord[],
  clock: LocalDateTimeClock,
): readonly FollowUpEnrichedRow[] {
  const leadMap = new Map(leads.map((item) => [item.id, item]));
  const employeeMap = new Map(employees.map((item) => [item.id, item]));
  const callById = new Map(calls.map((item) => [item.id, item]));

  const callsByLead = new Map<string, LeadCallRecord[]>();
  for (const call of calls) {
    const list = callsByLead.get(call.leadId) ?? [];
    list.push(call);
    callsByLead.set(call.leadId, list);
  }
  for (const list of callsByLead.values()) {
    list.sort((a, b) => b.calledAt.localeCompare(a.calledAt));
  }

  const followUpsByLead = new Map<string, LeadFollowUpRecord[]>();
  for (const fu of followUps) {
    const list = followUpsByLead.get(fu.leadId) ?? [];
    list.push(fu);
    followUpsByLead.set(fu.leadId, list);
  }
  for (const list of followUpsByLead.values()) {
    list.sort((a, b) =>
      `${b.followUpDate}T${b.followUpTime}`.localeCompare(
        `${a.followUpDate}T${a.followUpTime}`,
      ),
    );
  }

  const sortedFollowUps = [...followUps].sort((a, b) =>
    `${a.followUpDate}T${a.followUpTime}`.localeCompare(
      `${b.followUpDate}T${b.followUpTime}`,
    ),
  );

  return sortedFollowUps.map((followUp) => {
    const lead = leadMap.get(followUp.leadId) ?? null;
    const employee = employeeMap.get(followUp.employeeId) ?? null;
    const leadCalls = callsByLead.get(followUp.leadId) ?? [];
    const previousCall =
      (followUp.sourceCallId
        ? callById.get(followUp.sourceCallId)
        : undefined) ??
      leadCalls[0] ??
      null;

    const leadFollowUps = followUpsByLead.get(followUp.leadId) ?? [];
    const previousFollowUpsForLead = leadFollowUps.filter(
      (item) => item.id !== followUp.id,
    );

    const employeeName = employee?.name ?? "Unassigned";

    return {
      followUp,
      lead,
      customerName: lead?.contactPerson ?? "Unknown Customer",
      companyName: lead?.businessName ?? `Lead ${followUp.leadId}`,
      phoneNumber: lead?.phone ?? "N/A",
      customerEmail: extractCustomerEmail(lead),
      locationLabel: lead ? formatLeadLocation(lead) : "Not specified",
      employee,
      employeeName,
      employeeRole: employee?.designation ?? "Sales Rep",
      employeeActive: employee ? employee.status === "ACTIVE" : true,
      priority: resolveFollowUpPriority(followUp, lead),
      computedStatus: computeFollowUpStatus(followUp, clock),
      storedStatus: followUp.status,
      previousCall,
      previousCallDateLabel: previousCall
        ? formatDate(previousCall.calledAt, "MMM d, yyyy · h:mm a")
        : null,
      previousCallOutcome: previousCall?.outcome ?? lead?.status ?? null,
      previousCallNotes: previousCall?.notes ?? null,
      previousFollowUpsForLead,
      history: buildEffectiveHistory(followUp, employeeName),
    };
  });
}

export function filterEnrichedFollowUps(
  rows: readonly FollowUpEnrichedRow[],
  filters: FollowUpFilterState,
  todayDateStr: string = SSR_DEFAULT_LOCAL_CLOCK.dateStr,
): readonly FollowUpEnrichedRow[] {
  const query = filters.search.trim().toLowerCase();

  return rows.filter((row) => {
    if (query) {
      const haystack = [
        row.followUp.id,
        row.followUp.leadId,
        row.customerName,
        row.companyName,
        row.phoneNumber,
        row.lead?.alternatePhone ?? "",
        row.employeeName,
        row.followUp.title,
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(query)) {
        return false;
      }
    }

    if (filters.employeeId && row.followUp.employeeId !== filters.employeeId) {
      return false;
    }

    if (
      filters.priorities.length > 0 &&
      !filters.priorities.includes(row.priority)
    ) {
      return false;
    }

    if (
      filters.statuses.length > 0 &&
      !filters.statuses.includes(row.computedStatus)
    ) {
      return false;
    }

    if (filters.dueBuckets.length > 0) {
      const matchesBucket = filters.dueBuckets.some((bucket) => {
        switch (bucket) {
          case "due_today":
            return row.followUp.followUpDate === todayDateStr;
          case "overdue":
            return row.computedStatus === "OVERDUE";
          case "upcoming":
            return row.followUp.followUpDate > todayDateStr;
          case "pending":
            return row.computedStatus === "PENDING";
        }
      });
      if (!matchesBucket) {
        return false;
      }
    }

    if (filters.dateFrom && row.followUp.followUpDate < filters.dateFrom) {
      return false;
    }

    if (filters.dateTo && row.followUp.followUpDate > filters.dateTo) {
      return false;
    }

    return true;
  });
}

export function computeFollowUpOverviewStats(
  rows: readonly FollowUpEnrichedRow[],
  todayDateStr: string,
  completedFollowUpsOverride?: number,
): FollowUpOverviewStats {
  const overdueFollowUps = rows.filter(
    (row) => row.computedStatus === "OVERDUE",
  ).length;
  const pendingFollowUps = rows.filter(
    (row) => row.computedStatus === "PENDING",
  ).length;
  // Total current follow-ups includes only active pending and overdue items
  const totalFollowUps = pendingFollowUps + overdueFollowUps;
  const todaysFollowUps = rows.filter(
    (row) => row.followUp.followUpDate === todayDateStr,
  ).length;
  const upcomingFollowUps = rows.filter(
    (row) =>
      row.computedStatus === "PENDING" &&
      row.followUp.followUpDate > todayDateStr,
  ).length;
  const completedFollowUps =
    completedFollowUpsOverride !== undefined
      ? completedFollowUpsOverride
      : rows.filter((row) => row.computedStatus === "COMPLETED").length;

  return {
    totalFollowUps,
    todaysFollowUps,
    upcomingFollowUps,
    completedFollowUps,
    overdueFollowUps,
    pendingFollowUps,
  };
}

export function buildEmployeeFollowUpSummaries(
  employees: readonly EmployeeRecord[],
  rows: readonly FollowUpEnrichedRow[],
): readonly EmployeeFollowUpSummaryRow[] {
  return employees.map((emp) => {
    const assigned = rows.filter((row) => row.followUp.employeeId === emp.id);
    return {
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.name,
      designation: emp.designation,
      initials: emp.initials || getInitials(emp.name),
      active: emp.status === "ACTIVE",
      totalAssigned: assigned.length,
      pendingCount: assigned.filter((r) => r.computedStatus === "PENDING")
        .length,
      completedCount: assigned.filter((r) => r.computedStatus === "COMPLETED")
        .length,
      overdueCount: assigned.filter((r) => r.computedStatus === "OVERDUE")
        .length,
    };
  });
}

export function buildCalendarMonthGrid(
  monthDate: Date,
  rows: readonly FollowUpEnrichedRow[],
  todayDateStr: string,
): readonly FollowUpCalendarDayCell[] {
  const monthStart = startOfMonth(monthDate);
  const monthEnd = endOfMonth(monthDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const rawGridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

  // Ensure consistent 6-week (42-day) grid when helpful, or full weeks covering the month
  const days = eachDayOfInterval({ start: gridStart, end: rawGridEnd });
  const paddedDays =
    days.length < 35
      ? eachDayOfInterval({
          start: gridStart,
          end: addDays(gridStart, 34),
        })
      : days;

  const byDate = new Map<string, FollowUpEnrichedRow[]>();
  for (const row of rows) {
    const key = row.followUp.followUpDate;
    const list = byDate.get(key) ?? [];
    list.push(row);
    byDate.set(key, list);
  }

  return paddedDays.map((day) => {
    const dateKey = format(day, "yyyy-MM-dd");
    const dayRows = byDate.get(dateKey) ?? [];
    return {
      dateKey,
      dayNumber: day.getDate(),
      isCurrentMonth: isSameMonth(day, monthDate),
      isToday: dateKey === todayDateStr,
      totalCount: dayRows.length,
      pendingCount: dayRows.filter((r) => r.computedStatus === "PENDING").length,
      overdueCount: dayRows.filter((r) => r.computedStatus === "OVERDUE").length,
      completedCount: dayRows.filter((r) => r.computedStatus === "COMPLETED")
        .length,
      cancelledCount: dayRows.filter((r) => r.computedStatus === "CANCELLED")
        .length,
      rows: dayRows,
    };
  });
}

export function parseMonthAnchor(isoMonthDate: string): Date {
  const parsed = parseISO(`${isoMonthDate.slice(0, 7)}-01T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? new Date(2026, 10, 1)
    : parsed;
}

