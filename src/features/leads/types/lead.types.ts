export const LEAD_CALL_OUTCOMES = [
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
  "LOST_REQUESTED",
  "NOT_INTERESTED",
  "IN_FUTURE",
  "CONVERTED",
  "LOST",
  "WRONG_NUMBER",
] as const;

export type CallOutcome = (typeof LEAD_CALL_OUTCOMES)[number];
export type LeadCallOutcome = CallOutcome;

export const LEAD_STATUSES = LEAD_CALL_OUTCOMES;

export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type LeadManagementStatus = LeadStatus;

export const LEAD_ACTION_STATUSES = [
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
  "LOST_REQUESTED",
  "IN_FUTURE",
  "NOT_INTERESTED",
  "WRONG_NUMBER",
  "LOST",
  "CONVERTED",
] as const;

export type LeadActionStatus = (typeof LEAD_ACTION_STATUSES)[number];

export const LEAD_MANAGEMENT_SOURCES = [
  "LOCATION_EXPLORER",
  "Google Maps",
  "Instagram",
  "Website",
  "Business Directory",
  "Referral",
  "Manual Collection",
  "Other",
] as const;

export type LeadManagementSource = (typeof LEAD_MANAGEMENT_SOURCES)[number];

export const LEAD_MANAGEMENT_PRIORITIES = [
  "Low",
  "Medium",
  "High",
  "Urgent",
] as const;

export type LeadManagementPriority =
  (typeof LEAD_MANAGEMENT_PRIORITIES)[number];

export const LEAD_FOLLOW_UP_STATUSES = [
  "PENDING",
  "COMPLETED",
  "CANCELLED",
] as const;

export type LeadFollowUpStatus = (typeof LEAD_FOLLOW_UP_STATUSES)[number];

export const FOLLOW_UP_PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

export type FollowUpPriority = (typeof FOLLOW_UP_PRIORITIES)[number];

export type FollowUpHistoryAction =
  | "CREATED"
  | "UPDATED"
  | "RESCHEDULED"
  | "PRIORITY_CHANGED"
  | "COMPLETED"
  | "CANCELLED";

export interface LeadFollowUpHistoryEntry {
  readonly id: string;
  readonly action: FollowUpHistoryAction;
  readonly summary: string;
  readonly actorName: string;
  readonly timestamp: string;
}

export const LEAD_MEETING_STATUSES = [
  "SCHEDULED",
  "RESCHEDULED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type LeadMeetingStatus = (typeof LEAD_MEETING_STATUSES)[number];

export const LEAD_MEETING_MODES = ["IN_PERSON", "ONLINE"] as const;

export type LeadMeetingMode = (typeof LEAD_MEETING_MODES)[number];

export type LeadDateFilterPreset =
  | "all"
  | "today"
  | "last_7_days"
  | "last_30_days"
  | "this_month"
  | "custom";

export interface LeadEmployee {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly territory: string;
  readonly phone: string;
  readonly initials: string;
  readonly active?: boolean;
}

export interface LeadAssignmentHistoryEntry {
  readonly id: string;
  readonly leadId: string;
  readonly previousAssigneeId?: string;
  readonly newAssigneeId: string;
  readonly assignedById: string;
  readonly assignedByName: string;
  readonly roleType: "PRIMARY" | "FOLLOW_UP" | "FIELD_EXECUTIVE" | "SUPPORTING";
  readonly reason?: string;
  readonly timestamp: string;
}

export interface LeadRecord {
  readonly id: string;
  readonly businessName: string;
  readonly businessCategory: string;
  readonly contactPerson: string;
  readonly phone: string;
  readonly alternatePhone?: string;
  readonly district: string;
  readonly town: string;
  readonly area: string;
  readonly state?: string;
  readonly pincode?: string;
  readonly fullAddress?: string;
  readonly googleMapsUrl?: string;
  readonly googlePlaceId?: string;
  readonly websiteUrl?: string;
  readonly instagramUrl?: string;
  readonly source: LeadManagementSource;
  readonly discoveredBusinessId?: string;
  readonly requiredService: string;
  readonly priority: LeadManagementPriority;
  readonly description?: string;
  readonly status: LeadStatus;
  readonly latestCallId?: string;
  readonly latestCallAt?: string;
  readonly assignedEmployeeId?: string;
  /** Preserved original creator employee ID (never overwritten on reassignment). */
  readonly createdBy?: string;
  readonly assignedBy?: string;
  readonly assignedTo?: string;
  readonly followUpOwnerId?: string;
  readonly fieldExecutiveId?: string;
  readonly supportingEmployeeIds?: readonly string[];
  readonly assignmentHistory?: readonly LeadAssignmentHistoryEntry[];
  readonly nextFollowUpAt?: string;
  readonly nextMeetingAt?: string;
  readonly futureContactDate?: string;
  readonly futurePeriodLabel?: string;
  readonly lastActivityAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface LeadCallRecord {
  readonly id: string;
  readonly leadId: string;
  readonly calledAt: string;
  readonly employeeId: string;
  readonly outcome: CallOutcome;
  readonly previousStatus: LeadStatus;
  readonly durationMinutes: number;
  readonly notes: string;
  readonly followUpId?: string;
  readonly meetingId?: string;
  readonly scheduledDate?: string;
  readonly scheduledTime?: string;
  readonly futureContactDate?: string;
  readonly futurePeriodLabel?: string;
  readonly createdAt: string;
}

export interface LeadFollowUpRecord {
  readonly id: string;
  readonly leadId: string;
  readonly employeeId: string;
  readonly sourceCallId?: string;
  readonly title: string;
  readonly followUpDate: string;
  readonly followUpTime: string;
  readonly status: LeadFollowUpStatus;
  readonly priority?: FollowUpPriority;
  readonly notes?: string;
  readonly history?: readonly LeadFollowUpHistoryEntry[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface LeadMeetingRecord {
  readonly id: string;
  readonly leadId: string;
  readonly employeeId: string;
  readonly sourceCallId?: string;
  readonly title: string;
  readonly meetingDate: string;
  readonly meetingTime: string;
  readonly meetingMode?: LeadMeetingMode;
  readonly location?: string;
  readonly status: LeadMeetingStatus;
  readonly notes?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type LeadTimelineEventType =
  | "lead_created"
  | "assignment_changed"
  | "call_logged"
  | "follow_up_scheduled"
  | "follow_up_updated"
  | "follow_up_completed"
  | "follow_up_cancelled"
  | "meeting_scheduled"
  | "meeting_updated"
  | "meeting_completed"
  | "meeting_cancelled"
  | "lead_restored";

export interface LeadTimelineEvent {
  readonly id: string;
  readonly leadId: string;
  readonly type: LeadTimelineEventType;
  readonly title: string;
  readonly description: string;
  readonly actorName: string;
  readonly timestamp: string;
}

export interface LeadFilterState {
  readonly search: string;
  readonly statuses: readonly LeadStatus[];
  readonly priorities: readonly LeadManagementPriority[];
  readonly sources: readonly LeadManagementSource[];
  readonly employeeIds: readonly string[];
  readonly locations: readonly string[];
  readonly datePreset: LeadDateFilterPreset;
  readonly customFrom?: string;
  readonly customTo?: string;
}

export interface DeletedLeadRecord {
  readonly id: string;
  readonly lead: LeadRecord;
  readonly calls: readonly LeadCallRecord[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly timeline: readonly LeadTimelineEvent[];
  readonly deletedAt: string;
  readonly expiresAt: string;
  readonly deletedByName: string;
  readonly previousStatus: LeadStatus;
}

export interface LeadManagementStoreData {
  readonly leads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly calls: readonly LeadCallRecord[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly timeline: readonly LeadTimelineEvent[];
  readonly deletedLeads?: readonly DeletedLeadRecord[];
}
