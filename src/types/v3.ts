import type { CrmRole } from "@/config/permissions";

export type UserAccountStatus = "ACTIVE" | "INACTIVE";

export interface CrmUserAccount {
  readonly id: string;
  readonly employeeId: string;
  readonly username: string;
  readonly email: string;
  /** Demo-only credential verifier (NOT production security). */
  readonly demoPassword: string;
  readonly fullName: string;
  readonly role: CrmRole;
  readonly departmentId: string;
  readonly status: UserAccountStatus;
  readonly initials: string;
  readonly isDemoAccount?: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CrmSession {
  readonly userId: string;
  readonly employeeId: string;
  readonly username: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: CrmRole;
  readonly departmentId: string;
  readonly initials: string;
  readonly rememberMe: boolean;
  readonly issuedAt: string;
  readonly expiresAt: string;
}

export interface DepartmentRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly managerEmployeeId?: string;
  readonly isMeetingDepartment?: boolean;
  readonly active: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const FIELD_VISIT_STATUSES = [
  "REQUESTED",
  "ASSIGNED",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "RESCHEDULED",
  "CANCELLED",
] as const;

export type FieldVisitStatus = (typeof FIELD_VISIT_STATUSES)[number];

export const FIELD_VISIT_OUTCOMES = [
  "QUALIFIED_OPPORTUNITY",
  "FOLLOW_UP_NEEDED",
  "DEMO_REQUESTED",
  "PROPOSAL_REQUESTED",
  "NOT_INTERESTED",
  "OWNER_UNAVAILABLE",
] as const;

export type FieldVisitOutcome = (typeof FIELD_VISIT_OUTCOMES)[number];

export interface FieldVisitRecord {
  readonly id: string;
  readonly visitCode: string;
  readonly leadId: string;
  readonly businessName: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly customerLocation: string;
  readonly requestedById: string;
  readonly assignedById?: string;
  readonly fieldExecutiveId?: string;
  readonly scheduledDate: string;
  readonly scheduledTime: string;
  readonly status: FieldVisitStatus;
  readonly outcome?: FieldVisitOutcome;
  readonly purpose: string;
  readonly visitNotes?: string;
  readonly requirementsCollected?: string;
  readonly customerFeedback?: string;
  readonly nextVisitDate?: string;
  readonly completedAt?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

// ==================== DEPARTMENT MEETING WORKFLOW ====================

export const DEPARTMENT_MEETING_STATUSES = [
  "MEETING_REQUESTED",
  "MEETING_SCHEDULED",
  "AWAITING_EMPLOYEE_ASSIGNMENT",
  "EMPLOYEE_ASSIGNED",
  "MEETING_CONFIRMED",
  "MEETING_IN_PROGRESS",
  "REPORT_SUBMITTED",
  "MANAGER_REVIEWED",
  "RESCHEDULE_REQUESTED",
  "RESCHEDULED",
  "EMPLOYEE_UNAVAILABLE",
  "CUSTOMER_NOT_AVAILABLE",
  "CANCELLED",
  "REJECTED",
] as const;

export type DepartmentMeetingStatus =
  (typeof DEPARTMENT_MEETING_STATUSES)[number];

/** Statuses that count toward the max 2 meetings/employee/calendar-day limit. */
export const ACTIVE_CAPACITY_MEETING_STATUSES: readonly DepartmentMeetingStatus[] =
  [
    "EMPLOYEE_ASSIGNED",
    "MEETING_CONFIRMED",
    "MEETING_IN_PROGRESS",
    "REPORT_SUBMITTED",
    "MANAGER_REVIEWED",
  ];

export const DEPARTMENT_MEETING_TYPES = [
  "Online",
  "Offline",
  "Office Meeting",
  "Customer Location",
  "Other",
] as const;

export type DepartmentMeetingType = (typeof DEPARTMENT_MEETING_TYPES)[number];

export interface DepartmentMeetingReport {
  readonly attendance: "ATTENDED" | "CUSTOMER_NO_SHOW" | "PARTIAL";
  readonly actualStartTime: string;
  readonly actualEndTime: string;
  readonly customerRequirements: string;
  readonly discussionSummary: string;
  readonly servicesDiscussed: string;
  readonly technicalRequirements: string;
  readonly customerBudget: string;
  readonly customerInterestLevel: "HIGH" | "MEDIUM" | "LOW";
  readonly customerFeedback: string;
  readonly outcome: string;
  readonly nextAction: string;
  readonly followUpRecommendation: string;
  readonly supportingNotes?: string;
  readonly submittedAt: string;
  readonly submittedById: string;
  readonly submittedByName: string;
}

export interface DepartmentMeetingManagerReview {
  readonly decision:
    | "APPROVED"
    | "MORE_INFO_REQUESTED"
    | "RETURNED_FOR_CORRECTION"
    | "FOLLOW_UP_ASSIGNED"
    | "QUOTATION_INITIATED";
  readonly notes: string;
  readonly reviewedById: string;
  readonly reviewedByName: string;
  readonly reviewedAt: string;
}

export interface DepartmentMeetingAssignmentHistory {
  readonly id: string;
  readonly meetingId: string;
  readonly previousEmployeeId?: string;
  readonly newEmployeeId: string;
  readonly assignedById: string;
  readonly assignedByName: string;
  readonly reason: string;
  readonly timestamp: string;
}

export interface DepartmentMeetingRecord {
  readonly id: string;
  readonly meetingCode: string;
  readonly leadId: string;
  readonly customerName: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly email?: string;
  readonly title: string;
  readonly description: string;
  readonly departmentId: string;
  readonly meetingType: DepartmentMeetingType;
  readonly meetingMode: "IN_PERSON" | "ONLINE";
  readonly scheduledDate: string;
  readonly scheduledTime: string;
  readonly location: string;
  readonly priority: "Low" | "Medium" | "High" | "Urgent";
  readonly customerRequirements: string;
  readonly notes?: string;
  readonly requestedBy: string;
  readonly assignedEmployeeId?: string;
  readonly assignedBy?: string;
  readonly status: DepartmentMeetingStatus;
  readonly rescheduleReason?: string;
  readonly unavailabilityReason?: string;
  readonly meetingReport?: DepartmentMeetingReport;
  readonly managerReview?: DepartmentMeetingManagerReview;
  readonly assignmentHistory: readonly DepartmentMeetingAssignmentHistory[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

// ==================== MANAGER APPROVAL CENTER ====================

export const APPROVAL_REQUEST_TYPES = [
  "CONVERSION_REQUEST",
  "LOST_REQUEST",
  "MEETING_REPORT",
  "MEETING_RESCHEDULE",
  "FIELD_VISIT_REPORT",
] as const;

export type ApprovalRequestType = (typeof APPROVAL_REQUEST_TYPES)[number];

export const APPROVAL_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "MORE_INFO_REQUESTED",
  "RETURNED_FOR_CORRECTION",
] as const;

export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export interface ApprovalRequestRecord {
  readonly id: string;
  readonly type: ApprovalRequestType;
  readonly leadId: string;
  readonly customerName: string;
  readonly requestedById: string;
  readonly requestedByName: string;
  readonly assignedEmployeeId?: string;
  readonly departmentId?: string;
  readonly relatedEntityId?: string;
  readonly title: string;
  readonly details: string;
  readonly supportingNotes?: string;
  readonly status: ApprovalStatus;
  readonly decisionReason?: string;
  readonly decidedById?: string;
  readonly decidedByName?: string;
  readonly decidedAt?: string;
  readonly submittedAt: string;
  readonly updatedAt: string;
}

export interface CrmActivityLogRecord {
  readonly id: string;
  readonly actorUserId: string;
  readonly actorEmployeeId: string;
  readonly actorName: string;
  readonly actorRole: CrmRole;
  readonly module: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly summary: string;
  readonly timestamp: string;
}

export interface CrmSystemSettings {
  readonly brandName: string;
  readonly companyCredit: string;
  readonly currency: "INR";
  readonly deletedLeadRetentionDays: number;
  readonly defaultFollowUpReminderHours: number;
  readonly sessionTimeoutHours: number;
  readonly rememberMeDays: number;
  readonly lastDataResetAt: string;
  readonly updatedAt: string;
}

export interface CrmStoredNotification {
  readonly id: string;
  readonly targetUserId?: string;
  readonly targetRole?: CrmRole;
  readonly title: string;
  readonly message: string;
  readonly tone: "success" | "info" | "warning" | "error";
  readonly module: string;
  readonly actionHref?: string;
  readonly read: boolean;
  readonly createdAt: string;
}
