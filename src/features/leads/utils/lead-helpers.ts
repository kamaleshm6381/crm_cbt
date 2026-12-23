import {
  differenceInCalendarDays,
  isSameDay,
  isSameMonth,
  isValid,
  parseISO,
} from "date-fns";
import type { SelectOption, StatusTone } from "@/types";
import type {
  CallOutcome,
  LeadActionStatus,
  LeadCallRecord,
  LeadDateFilterPreset,
  LeadEmployee,
  LeadFollowUpRecord,
  LeadFollowUpStatus,
  LeadManagementPriority,
  LeadMeetingMode,
  LeadMeetingRecord,
  LeadMeetingStatus,
  LeadRecord,
  LeadStatus,
} from "../types/lead.types";

export const LEAD_STATUS_TONE_MAP: Record<LeadStatus, StatusTone> = {
  NEW: "info",
  NOT_INTERESTED: "neutral",
  IN_FUTURE: "info",
  FOLLOW_UP: "warning",
  MEETING_SCHEDULED: "default",
  CONVERTED: "success",
  WRONG_NUMBER: "danger",
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New Lead (Ready to Call)",
  NOT_INTERESTED: "Not Interested",
  IN_FUTURE: "Future Lead",
  FOLLOW_UP: "Follow-up Scheduled",
  MEETING_SCHEDULED: "Meeting Scheduled / Reschedule",
  CONVERTED: "Converted",
  WRONG_NUMBER: "Wrong Number",
};

export const CALL_OUTCOME_TONE_MAP: Record<CallOutcome, StatusTone> = {
  NEW: "info",
  NOT_INTERESTED: "neutral",
  IN_FUTURE: "info",
  FOLLOW_UP: "warning",
  MEETING_SCHEDULED: "default",
  CONVERTED: "success",
  WRONG_NUMBER: "danger",
};

export const CALL_OUTCOME_LABELS: Record<CallOutcome, string> = {
  NEW: "New Lead (Pending Call)",
  NOT_INTERESTED: "Not Interested",
  IN_FUTURE: "Future Lead",
  FOLLOW_UP: "Follow-up / Reschedule",
  MEETING_SCHEDULED: "Meeting Scheduled / Reschedule",
  CONVERTED: "Converted",
  WRONG_NUMBER: "Wrong Number",
};

export const LEAD_ACTION_STATUS_OPTIONS: readonly SelectOption[] = [
  { label: "Follow-up", value: "FOLLOW_UP" },
  { label: "Meeting Scheduled", value: "MEETING_SCHEDULED" },
  { label: "Future Lead", value: "IN_FUTURE" },
  { label: "Not Interested", value: "NOT_INTERESTED" },
  { label: "Invalid Leads (Wrong Number)", value: "WRONG_NUMBER" },
  { label: "Converted", value: "CONVERTED" },
];

export const LEAD_MEETING_MODE_LABELS: Record<LeadMeetingMode, string> = {
  IN_PERSON: "In-Person Visit (Direct Meet)",
  ONLINE: "Virtual Meeting (Online Meet)",
};

export const LEAD_MEETING_MODE_SHORT_LABELS: Record<LeadMeetingMode, string> = {
  IN_PERSON: "In-Person",
  ONLINE: "Online Meet",
};

export function getInitialActionStatus(status: LeadStatus): LeadActionStatus {
  if (
    status === "FOLLOW_UP" ||
    status === "MEETING_SCHEDULED" ||
    status === "IN_FUTURE" ||
    status === "NOT_INTERESTED" ||
    status === "WRONG_NUMBER" ||
    status === "CONVERTED"
  ) {
    return status;
  }
  return "FOLLOW_UP";
}

export function addFutureMonthsIso(
  months: number,
  baseDate: string = getLocalDateInputValue(),
): string {
  const parsed = parseISO(baseDate);
  const start = isValid(parsed) ? parsed : new Date();
  const next = new Date(
    start.getFullYear(),
    start.getMonth() + months,
    start.getDate(),
  );
  return getLocalDateInputValue(next);
}

export const FOLLOW_UP_STATUS_TONE_MAP: Record<LeadFollowUpStatus, StatusTone> =
  {
    PENDING: "warning",
    COMPLETED: "success",
    CANCELLED: "muted",
  };

export const MEETING_STATUS_TONE_MAP: Record<LeadMeetingStatus, StatusTone> = {
  SCHEDULED: "info",
  RESCHEDULED: "warning",
  COMPLETED: "success",
  CANCELLED: "muted",
};

export const PRIORITY_TONE_MAP: Record<LeadManagementPriority, StatusTone> = {
  Low: "neutral",
  Medium: "info",
  High: "warning",
  Urgent: "danger",
};

export function getLocalDateInputValue(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isPastDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return true;
  }
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) {
    return true;
  }
  return dateStr < getLocalDateInputValue();
}

export function isPastDateTime(dateStr: string, timeStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !/^\d{2}:\d{2}$/.test(timeStr)) {
    return false;
  }
  const target = new Date(`${dateStr}T${timeStr}:00`);
  if (Number.isNaN(target.getTime())) {
    return false;
  }
  return target.getTime() < Date.now();
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function normalizeBusinessName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function findDuplicateLeads(
  leads: readonly LeadRecord[],
  phone: string,
  businessName: string,
  excludeLeadId?: string,
): {
  readonly phoneMatches: readonly LeadRecord[];
  readonly businessMatches: readonly LeadRecord[];
} {
  const normalizedPhone = normalizePhoneDigits(phone);
  const normalizedBusiness = normalizeBusinessName(businessName);

  const phoneMatches =
    normalizedPhone.length >= 10
      ? leads.filter(
          (lead) =>
            lead.id !== excludeLeadId &&
            (normalizePhoneDigits(lead.phone) === normalizedPhone ||
              (lead.alternatePhone
                ? normalizePhoneDigits(lead.alternatePhone) === normalizedPhone
                : false)),
        )
      : [];

  const businessMatches =
    normalizedBusiness.length >= 3
      ? leads.filter(
          (lead) =>
            lead.id !== excludeLeadId &&
            normalizeBusinessName(lead.businessName) === normalizedBusiness,
        )
      : [];

  return { phoneMatches, businessMatches };
}

export function getNextRecordId<T extends { readonly id: string }>(
  records: readonly T[],
  prefix: string,
  baseSeed: number,
): string {
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escaped}(\\d+)$`);
  const maxNumber = records.reduce((max, record) => {
    const match = pattern.exec(record.id);
    if (!match?.[1]) {
      return max;
    }
    const parsed = Number.parseInt(match[1], 10);
    return Number.isNaN(parsed) ? max : Math.max(max, parsed);
  }, baseSeed);

  return `${prefix}${maxNumber + 1}`;
}

export function getNextLeadId(leads: readonly LeadRecord[]): string {
  return getNextRecordId(leads, "LD-", 1000);
}

export function formatLeadLocation(
  lead: Pick<LeadRecord, "area" | "town" | "district">,
): string {
  return `${lead.area}, ${lead.town} (${lead.district})`;
}

export function matchesLeadDatePreset(
  isoDate: string,
  preset: LeadDateFilterPreset,
  referenceDate: Date,
): boolean {
  if (preset === "all") {
    return true;
  }
  const date = parseISO(isoDate);
  if (!isValid(date)) {
    return false;
  }

  if (preset === "today") {
    return isSameDay(date, referenceDate);
  }
  if (preset === "this_month") {
    return isSameMonth(date, referenceDate);
  }

  const daysDiff = differenceInCalendarDays(referenceDate, date);
  if (preset === "last_7_days") {
    return daysDiff >= 0 && daysDiff <= 7;
  }
  if (preset === "last_30_days") {
    return daysDiff >= 0 && daysDiff <= 30;
  }
  return true;
}

export function combineDateTimeIso(date: string, time: string): string | undefined {
  if (!date) {
    return undefined;
  }
  const safeTime = time || "10:00";
  return `${date}T${safeTime}:00`;
}

export function getUpcomingFollowUpIso(
  followUps: readonly LeadFollowUpRecord[],
  leadId: string,
): string | undefined {
  const pending = followUps
    .filter((item) => item.leadId === leadId && item.status === "PENDING")
    .map((item) => `${item.followUpDate}T${item.followUpTime}:00`)
    .sort();

  return pending[0];
}

export function getUpcomingMeetingIso(
  meetings: readonly LeadMeetingRecord[],
  leadId: string,
): string | undefined {
  const scheduled = meetings
    .filter(
      (item) =>
        item.leadId === leadId &&
        (item.status === "SCHEDULED" || item.status === "RESCHEDULED"),
    )
    .map((item) => `${item.meetingDate}T${item.meetingTime}:00`)
    .sort();

  return scheduled[0];
}

export function getLatestCallForLead(
  calls: readonly LeadCallRecord[],
  lead: Pick<LeadRecord, "id" | "latestCallId">,
): LeadCallRecord | undefined {
  if (lead.latestCallId) {
    const byId = calls.find((call) => call.id === lead.latestCallId);
    if (byId) {
      return byId;
    }
  }
  const leadCalls = calls
    .filter((call) => call.leadId === lead.id)
    .sort((a, b) => b.calledAt.localeCompare(a.calledAt));
  return leadCalls[0];
}

export function deriveLeadStatusFromCalls(
  calls: readonly LeadCallRecord[],
  lead: Pick<LeadRecord, "id" | "latestCallId">,
): LeadStatus {
  const latestCall = getLatestCallForLead(calls, lead);
  return latestCall ? latestCall.outcome : "NEW";
}

export function getRelevantScheduleForLead(
  lead: Pick<
    LeadRecord,
    "id" | "status" | "nextFollowUpAt" | "nextMeetingAt"
  >,
  followUps: readonly LeadFollowUpRecord[],
  meetings: readonly LeadMeetingRecord[],
): {
  readonly kind: "FOLLOW_UP" | "MEETING";
  readonly dateTime: string;
  readonly meetingMode?: LeadMeetingMode;
} | null {
  if (lead.status === "MEETING_SCHEDULED") {
    const activeMeetings = meetings
      .filter(
        (item) =>
          item.leadId === lead.id &&
          (item.status === "SCHEDULED" || item.status === "RESCHEDULED"),
      )
      .sort((a, b) =>
        `${a.meetingDate}T${a.meetingTime}`.localeCompare(
          `${b.meetingDate}T${b.meetingTime}`,
        ),
      );
    const nextMeeting = activeMeetings[0];
    const dateTime =
      (nextMeeting
        ? `${nextMeeting.meetingDate}T${nextMeeting.meetingTime}:00`
        : undefined) ?? lead.nextMeetingAt;
    return dateTime
      ? {
          kind: "MEETING",
          dateTime,
          meetingMode: nextMeeting?.meetingMode,
        }
      : null;
  }

  if (lead.status === "FOLLOW_UP") {
    const dateTime =
      getUpcomingFollowUpIso(followUps, lead.id) ?? lead.nextFollowUpAt;
    return dateTime ? { kind: "FOLLOW_UP", dateTime } : null;
  }

  if (
    lead.status === "NOT_INTERESTED" ||
    lead.status === "CONVERTED" ||
    lead.status === "WRONG_NUMBER"
  ) {
    return null;
  }

  const nextMeeting =
    getUpcomingMeetingIso(meetings, lead.id) ?? lead.nextMeetingAt;
  const nextFollowUp =
    getUpcomingFollowUpIso(followUps, lead.id) ?? lead.nextFollowUpAt;

  if (nextMeeting && (!nextFollowUp || nextMeeting <= nextFollowUp)) {
    return { kind: "MEETING", dateTime: nextMeeting };
  }
  if (nextFollowUp) {
    return { kind: "FOLLOW_UP", dateTime: nextFollowUp };
  }
  return null;
}

export function getEmployeeById(
  employees: readonly LeadEmployee[],
  employeeId?: string,
): LeadEmployee | undefined {
  if (!employeeId) {
    return undefined;
  }
  return employees.find((emp) => emp.id === employeeId);
}

export function buildAssignableEmployeeOptions(
  employees: readonly LeadEmployee[],
  options?: {
    readonly currentAssigneeId?: string;
    readonly includeUnassigned?: boolean;
    readonly formatMode?: "territory" | "name";
  },
): readonly SelectOption[] {
  const {
    currentAssigneeId,
    includeUnassigned = false,
    formatMode = "territory",
  } = options ?? {};

  const items: SelectOption[] = employees
    .filter((emp) => emp.active !== false || emp.id === currentAssigneeId)
    .map((emp) => {
      const base =
        formatMode === "name" ? emp.name : `${emp.name} (${emp.territory})`;
      return {
        label: emp.active === false ? `${base} (Inactive)` : base,
        value: emp.id,
      };
    });

  if (includeUnassigned) {
    return [{ label: "Unassigned", value: "" }, ...items];
  }
  return items;
}
