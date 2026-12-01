export const EMPLOYEE_STATUSES = ["ACTIVE", "INACTIVE"] as const;

export type EmployeeAccountStatus = (typeof EMPLOYEE_STATUSES)[number];

export const EMPLOYEE_DESIGNATIONS = [
  "Sales Manager",
  "Senior Executive",
  "Territory Rep",
  "Field Specialist",
  "Inside Sales SDR",
  "Account Executive",
] as const;

export type EmployeeDesignation = (typeof EMPLOYEE_DESIGNATIONS)[number];

export const EMPLOYEE_DEPARTMENTS = [
  "Enterprise Sales",
  "Field Operations",
  "Inside Sales",
  "Regional Accounts",
  "Channel Partnerships",
] as const;

export type EmployeeDepartment = (typeof EMPLOYEE_DEPARTMENTS)[number];

export const EMPLOYEE_PERFORMANCE_PRESETS = [
  "today",
  "this_week",
  "this_month",
  "custom",
] as const;

export type EmployeePerformancePreset =
  (typeof EMPLOYEE_PERFORMANCE_PRESETS)[number];

export interface EmployeePerformanceDateFilter {
  readonly preset: EmployeePerformancePreset;
  readonly customFrom: string;
  readonly customTo: string;
}

export interface EmployeeTargets {
  readonly monthlyLeadTarget: number;
  readonly monthlyCallTarget: number;
  readonly monthlyConversionTarget: number;
  readonly monthlyMeetingTarget: number;
}

export interface EmployeeRecord extends EmployeeTargets {
  readonly id: string;
  readonly employeeCode: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly designation: EmployeeDesignation;
  readonly department: EmployeeDepartment;
  readonly joiningDate: string;
  readonly status: EmployeeAccountStatus;
  readonly initials: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface EmployeePerformanceMetrics {
  readonly employeeId: string;
  readonly assignedLeads: number;
  readonly leadsContacted: number;
  readonly totalCalls: number;
  readonly callsCompleted: number;
  readonly connectedCalls: number;
  readonly followUpsPending: number;
  readonly followUpsCompleted: number;
  readonly meetingsScheduled: number;
  readonly meetingsCompleted: number;
  readonly convertedLeads: number;
  readonly conversionRate: number;
  readonly leadTargetPct: number;
  readonly callTargetPct: number;
  readonly conversionTargetPct: number;
  readonly meetingTargetPct: number;
  readonly overallTargetPct: number;
}

export interface EmployeeEnrichedRow {
  readonly employee: EmployeeRecord;
  readonly metrics: EmployeePerformanceMetrics;
}

export interface EmployeeOverviewStats {
  readonly totalEmployees: number;
  readonly activeEmployees: number;
  readonly inactiveEmployees: number;
  readonly totalAssignedLeads: number;
  readonly averageConversionRate: number;
  readonly activeSharePct: number;
}

export interface EmployeeFilterState {
  readonly search: string;
  readonly statuses: readonly EmployeeAccountStatus[];
  readonly designations: readonly EmployeeDesignation[];
}

export type EmployeeActivityKind =
  | "call"
  | "follow_up"
  | "meeting"
  | "assignment"
  | "status_change";

export interface EmployeeActivityItem {
  readonly id: string;
  readonly kind: EmployeeActivityKind;
  readonly leadId: string;
  readonly leadName: string;
  readonly title: string;
  readonly description: string;
  readonly timestamp: string;
}

