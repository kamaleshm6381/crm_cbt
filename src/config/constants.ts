export const QUERY_STALE_TIME_MS = 1000 * 60 * 2;
export const QUERY_GC_TIME_MS = 1000 * 60 * 10;

export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
] as const;

export const LEAD_SOURCES = [
  "website",
  "referral",
  "cold_call",
  "location_explorer",
  "social_media",
  "event",
] as const;

export const PRIORITY_LEVELS = ["low", "medium", "high", "urgent"] as const;

export const CALL_OUTCOMES = [
  "connected",
  "no_answer",
  "voicemail",
  "busy",
  "callback_requested",
] as const;

export const FOLLOW_UP_STATUSES = [
  "pending",
  "completed",
  "overdue",
  "rescheduled",
] as const;

export const MEETING_STATUSES = [
  "scheduled",
  "completed",
  "cancelled",
  "no_show",
] as const;

export const CUSTOMER_STATUSES = ["active", "onboarding", "at_risk", "churned"] as const;

export const QUOTATION_STATUSES = [
  "draft",
  "sent",
  "approved",
  "rejected",
  "expired",
] as const;

export const EMPLOYEE_ROLES = [
  "admin",
  "sales_manager",
  "account_executive",
  "sdr",
  "field_rep",
] as const;

