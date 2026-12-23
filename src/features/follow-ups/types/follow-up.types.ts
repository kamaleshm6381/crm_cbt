import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import {
  FOLLOW_UP_PRIORITIES,
  type CallOutcome,
  type FollowUpPriority,
  type LeadCallRecord,
  type LeadFollowUpHistoryEntry,
  type LeadFollowUpRecord,
  type LeadFollowUpStatus,
  type LeadRecord,
  type LeadStatus,
} from "@/features/leads/types/lead.types";

export { FOLLOW_UP_PRIORITIES, type FollowUpPriority };

export const FOLLOW_UP_COMPUTED_STATUSES = [
  "PENDING",
  "COMPLETED",
  "OVERDUE",
  "CANCELLED",
] as const;

export type FollowUpComputedStatus =
  (typeof FOLLOW_UP_COMPUTED_STATUSES)[number];

export const FOLLOW_UP_DUE_BUCKETS = [
  "due_today",
  "overdue",
  "upcoming",
  "pending",
] as const;

export type FollowUpDueBucket = (typeof FOLLOW_UP_DUE_BUCKETS)[number];

export interface FollowUpFilterState {
  readonly search: string;
  readonly employeeId: string;
  readonly dateFrom: string;
  readonly dateTo: string;
  readonly priorities: readonly FollowUpPriority[];
  readonly statuses: readonly FollowUpComputedStatus[];
  readonly dueBuckets: readonly FollowUpDueBucket[];
}

export interface FollowUpEnrichedRow {
  readonly followUp: LeadFollowUpRecord;
  readonly lead: LeadRecord | null;
  readonly customerName: string;
  readonly companyName: string;
  readonly phoneNumber: string;
  readonly customerEmail: string;
  readonly locationLabel: string;
  readonly employee: EmployeeRecord | null;
  readonly employeeName: string;
  readonly employeeRole: string;
  readonly employeeActive: boolean;
  readonly priority: FollowUpPriority;
  readonly computedStatus: FollowUpComputedStatus;
  readonly storedStatus: LeadFollowUpStatus;
  readonly previousCall: LeadCallRecord | null;
  readonly previousCallDateLabel: string | null;
  readonly previousCallOutcome: CallOutcome | LeadStatus | null;
  readonly previousCallNotes: string | null;
  readonly previousFollowUpsForLead: readonly LeadFollowUpRecord[];
  readonly history: readonly LeadFollowUpHistoryEntry[];
}

export interface FollowUpOverviewStats {
  readonly totalFollowUps: number;
  readonly todaysFollowUps: number;
  readonly upcomingFollowUps: number;
  readonly completedFollowUps: number;
  readonly overdueFollowUps: number;
  readonly pendingFollowUps: number;
}

export interface EmployeeFollowUpSummaryRow {
  readonly employeeId: string;
  readonly employeeCode: string;
  readonly employeeName: string;
  readonly designation: string;
  readonly initials: string;
  readonly active: boolean;
  readonly totalAssigned: number;
  readonly pendingCount: number;
  readonly completedCount: number;
  readonly overdueCount: number;
}

export interface FollowUpCalendarDayCell {
  readonly dateKey: string;
  readonly dayNumber: number;
  readonly isCurrentMonth: boolean;
  readonly isToday: boolean;
  readonly totalCount: number;
  readonly pendingCount: number;
  readonly overdueCount: number;
  readonly completedCount: number;
  readonly cancelledCount: number;
  readonly rows: readonly FollowUpEnrichedRow[];
}

