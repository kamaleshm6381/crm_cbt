import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import type {
  LeadCallRecord,
  LeadFollowUpRecord,
  LeadFollowUpStatus,
  LeadManagementPriority,
  LeadManagementSource,
  LeadMeetingRecord,
  LeadRecord,
  LeadStatus,
} from "@/features/leads/types/lead.types";

export const CALL_ASSIGNMENT_FILTER_OPTIONS = [
  "all",
  "assigned",
  "unassigned",
] as const;

export type CallAssignmentFilter =
  (typeof CALL_ASSIGNMENT_FILTER_OPTIONS)[number];

export const CALL_DURATION_FILTER_OPTIONS = [
  "all",
  "short",
  "medium",
  "long",
] as const;

export type CallDurationBucket = (typeof CALL_DURATION_FILTER_OPTIONS)[number];

export const CALL_FOLLOW_UP_FILTER_OPTIONS = ["all", "yes", "no"] as const;

export type CallFollowUpFilter = (typeof CALL_FOLLOW_UP_FILTER_OPTIONS)[number];

export type EffectiveFollowUpStatus = LeadFollowUpStatus | "OVERDUE";

export const CALL_ANALYTICS_PRESETS = [
  "today",
  "this_week",
  "this_month",
  "last_month",
  "custom",
] as const;

export type CallAnalyticsPreset = (typeof CALL_ANALYTICS_PRESETS)[number];

export interface CallAnalyticsDateFilter {
  readonly preset: CallAnalyticsPreset;
  readonly customFrom: string;
  readonly customTo: string;
}

export interface CallHistoryFilterState {
  readonly search: string;
  readonly dateFrom: string;
  readonly dateTo: string;
  readonly employeeId: string;
  readonly outcomes: readonly LeadStatus[];
  readonly duration: CallDurationBucket;
  readonly leadSource: LeadManagementSource | "all";
  readonly followUpRequired: CallFollowUpFilter;
  readonly priorities: readonly LeadManagementPriority[];
  readonly assignment: CallAssignmentFilter;
}

export interface CallHistoryEnrichedRow {
  readonly call: LeadCallRecord;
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
  readonly callDateIso: string;
  readonly callDateLabel: string;
  readonly callTimeLabel: string;
  readonly isConnected: boolean;
  readonly linkedFollowUp: LeadFollowUpRecord | null;
  readonly followUpStatus: EffectiveFollowUpStatus | null;
  readonly followUpDateLabel: string | null;
  readonly linkedMeeting: LeadMeetingRecord | null;
  readonly previousCallsForLead: readonly LeadCallRecord[];
  readonly latestLeadCallId?: string;
}

export interface CallHistoryOverviewStats {
  readonly totalCalls: number;
  readonly todayCalls: number;
  readonly connectedCalls: number;
  readonly notAnsweredCalls: number;
  readonly followUpsGenerated: number;
  readonly pendingFollowUpsCount: number;
  readonly overdueFollowUpsCount: number;
  readonly convertedLeadsCount: number;
  readonly conversionRatePct: number;
  readonly connectionRatePct: number;
  readonly averageDurationMinutes: number;
}

export interface CallDailyTrendPoint {
  readonly dateKey: string;
  readonly dateLabel: string;
  readonly totalCalls: number;
  readonly connectedCalls: number;
  readonly notAnsweredCalls: number;
  readonly followUpsGenerated: number;
}

export interface CallOutcomeChartPoint {
  readonly outcome: LeadStatus;
  readonly label: string;
  readonly count: number;
  readonly percentage: number;
  readonly fill: string;
}

export interface EmployeeCallStatRow {
  readonly employeeId: string;
  readonly employeeCode: string;
  readonly employeeName: string;
  readonly designation: string;
  readonly initials: string;
  readonly active: boolean;
  readonly totalCalls: number;
  readonly connectedCalls: number;
  readonly notAnsweredCalls: number;
  readonly followUpsGenerated: number;
  readonly meetingsScheduled: number;
  readonly convertedLeads: number;
  readonly avgDurationMinutes: number;
  readonly connectionRatePct: number;
}

