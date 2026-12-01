import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import type { FollowUpComputedStatus } from "@/features/follow-ups/types/follow-up.types";
import type {
  LeadCallRecord,
  LeadFollowUpRecord,
  LeadManagementPriority,
  LeadManagementSource,
  LeadMeetingRecord,
  LeadRecord,
  LeadStatus,
} from "@/features/leads/types/lead.types";
import type { StatusTone } from "@/types";

export const SALES_PIPELINE_STAGES = [
  "NEW_LEAD",
  "CONTACTED",
  "INTERESTED",
  "FOLLOW_UP",
  "MEETING_SCHEDULED",
  "PROPOSAL_SENT",
  "NEGOTIATION",
  "CONVERTED",
  "LOST",
] as const;

export type SalesPipelineStage = (typeof SALES_PIPELINE_STAGES)[number];

export interface PipelineStageConfig {
  readonly id: SalesPipelineStage;
  readonly label: string;
  readonly columnTitle: string;
  readonly tone: StatusTone;
  readonly colorHex: string;
  readonly accentClass: string;
  readonly description: string;
  readonly defaultProbability: number;
  readonly isTerminal: boolean;
  readonly order: number;
}

export const PIPELINE_ANALYTICS_PRESETS = [
  "this_week",
  "this_month",
  "last_month",
  "this_quarter",
  "custom",
] as const;

export type PipelineAnalyticsPreset =
  (typeof PIPELINE_ANALYTICS_PRESETS)[number];

export interface PipelineAnalyticsDateFilter {
  readonly preset: PipelineAnalyticsPreset;
  readonly customFrom: string;
  readonly customTo: string;
}

export interface OpportunityProposalRecord {
  readonly id: string;
  readonly quoteNumber: string;
  readonly leadId: string;
  readonly title: string;
  readonly amountInr: number;
  readonly status: "Draft" | "Sent" | "Approved" | "Negotiating" | "Expired";
  readonly validUntil: string;
  readonly createdAt: string;
  readonly sentByName: string;
}

export interface PipelineStageTransitionEvent {
  readonly id: string;
  readonly leadId: string;
  readonly fromStage: SalesPipelineStage;
  readonly toStage: SalesPipelineStage;
  readonly changedAt: string;
  readonly changedBy: string;
  readonly note?: string;
  readonly isReopen?: boolean;
}

export interface PipelineOpportunityOverride {
  readonly leadId: string;
  readonly opportunityId: string;
  readonly stage: SalesPipelineStage;
  readonly dealValueInr: number;
  readonly currency: "INR";
  readonly probabilityPct: number;
  readonly expectedClosingDate: string;
  readonly contactEmail?: string;
  readonly closingNote?: string;
  readonly lastStageUpdatedAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PipelineWorkspaceStore {
  readonly overrides: Readonly<Record<string, PipelineOpportunityOverride>>;
  readonly stageHistory: readonly PipelineStageTransitionEvent[];
  readonly proposals: readonly OpportunityProposalRecord[];
}

export interface PipelineEnrichedOpportunity {
  readonly opportunityId: string;
  readonly leadId: string;
  readonly lead: LeadRecord;
  readonly customerName: string;
  readonly companyName: string;
  readonly phoneNumber: string;
  readonly email: string | null;
  readonly locationLabel: string;
  readonly assignedEmployee: EmployeeRecord | null;
  readonly assignedEmployeeName: string;
  readonly leadSource: LeadManagementSource;
  readonly priority: LeadManagementPriority;
  readonly salesStage: SalesPipelineStage;
  readonly callOutcomeStatus: LeadStatus;
  readonly dealValueInr: number;
  readonly currency: "INR";
  readonly probabilityPct: number;
  readonly weightedValueInr: number;
  readonly expectedClosingDate: string;
  readonly closingNote?: string;
  readonly lastContactAt: string | null;
  readonly nextFollowUpAt: string | null;
  readonly nextFollowUpStatus: FollowUpComputedStatus | null;
  readonly nextFollowUpId: string | null;
  readonly nextMeetingAt: string | null;
  readonly calls: readonly LeadCallRecord[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly proposals: readonly OpportunityProposalRecord[];
  readonly stageHistory: readonly PipelineStageTransitionEvent[];
  readonly lastStageUpdatedAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PipelineFilterState {
  readonly search: string;
  readonly employeeId: string;
  readonly sources: readonly LeadManagementSource[];
  readonly priorities: readonly LeadManagementPriority[];
  readonly stages: readonly SalesPipelineStage[];
  readonly dateFrom: string;
  readonly dateTo: string;
}

export interface PipelineOverviewStats {
  readonly totalPipelineLeads: number;
  readonly activeOpportunities: number;
  readonly meetingsScheduled: number;
  readonly upcomingMeetingsCount: number;
  readonly convertedLeads: number;
  readonly lostOpportunities: number;
  readonly potentialRevenueInr: number;
  readonly weightedPotentialRevenueInr: number;
}

export interface PipelineValueSummary {
  readonly totalPipelineValueInr: number;
  readonly weightedPipelineValueInr: number;
  readonly convertedRevenueInr: number;
  readonly lostOpportunityValueInr: number;
  readonly averageDealSizeInr: number;
  readonly winRatePct: number;
}

export interface PipelineStageDistributionPoint {
  readonly stage: SalesPipelineStage;
  readonly label: string;
  readonly count: number;
  readonly dealValueInr: number;
  readonly weightedValueInr: number;
  readonly colorHex: string;
}

export interface PipelineMonthlyConversionPoint {
  readonly monthKey: string;
  readonly monthLabel: string;
  readonly totalCreated: number;
  readonly convertedCount: number;
  readonly lostCount: number;
  readonly conversionRatePct: number;
}

export interface EmployeePipelinePerformanceRow {
  readonly employeeId: string;
  readonly employeeName: string;
  readonly designation: string;
  readonly totalLeads: number;
  readonly activeOpportunities: number;
  readonly convertedLeads: number;
  readonly lostLeads: number;
  readonly conversionRatePct: number;
  readonly totalPipelineValueInr: number;
  readonly weightedValueInr: number;
  readonly convertedRevenueInr: number;
}

export interface PipelineRevenueTrendPoint {
  readonly periodKey: string;
  readonly label: string;
  readonly potentialValueInr: number;
  readonly weightedValueInr: number;
  readonly convertedRevenueInr: number;
}

export interface StageTransitionValidationResult {
  readonly valid: boolean;
  readonly requiresConfirmation: boolean;
  readonly isReopen: boolean;
  readonly canReopen: boolean;
  readonly reason: string | null;
}

