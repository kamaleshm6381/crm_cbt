import type { StatTrendDirection } from "@/components/common/stat-card";
import type { StatusTone } from "@/types";

export const DASHBOARD_DATE_RANGE_PRESETS = [
  "today",
  "last_7_days",
  "last_30_days",
  "this_month",
  "custom",
] as const;

export type DashboardDateRangePreset =
  (typeof DASHBOARD_DATE_RANGE_PRESETS)[number];

export interface DashboardDateFilter {
  readonly preset: DashboardDateRangePreset;
  readonly customFrom: string;
  readonly customTo: string;
}

export type DashboardKpiId =
  | "totalLeads"
  | "callsToday"
  | "pendingFollowUps"
  | "convertedLeads";

export interface DashboardKpiMetric {
  readonly id: DashboardKpiId;
  readonly title: string;
  readonly value: number;
  readonly trendValue: string;
  readonly trendDirection: StatTrendDirection;
  readonly comparisonLabel: string;
  readonly description: string;
}

export interface LeadTrendPoint {
  readonly dateLabel: string;
  readonly isoDate: string;
  readonly generated: number;
  readonly contacted: number;
  readonly converted: number;
}

export type DashboardLeadSourceName =
  | "Google Maps"
  | "Instagram"
  | "Website"
  | "Referrals"
  | "Manual Collection";

export interface LeadSourceMetric {
  readonly source: DashboardLeadSourceName;
  readonly count: number;
  readonly percentage: number;
  readonly fill: string;
}

export type DashboardPipelineStageName =
  | "New"
  | "Contacted"
  | "Interested"
  | "Follow-up"
  | "Converted"
  | "Not Interested";

export interface SalesPipelineStage {
  readonly stage: DashboardPipelineStageName;
  readonly count: number;
  readonly conversionShare: number;
  readonly fill: string;
  readonly tone: StatusTone;
}

export interface EmployeePerformanceRow {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly initials: string;
  readonly assignedLeads: number;
  readonly callsCompleted: number;
  readonly followUpsCompleted: number;
  readonly convertedLeads: number;
  readonly conversionRate: number;
}

export type DashboardActivityType =
  | "new_lead"
  | "customer_contacted"
  | "follow_up_scheduled"
  | "marked_interested"
  | "lead_converted"
  | "marked_not_interested";

export interface DashboardActivityItem {
  readonly id: string;
  readonly type: DashboardActivityType;
  readonly description: string;
  readonly employeeName: string;
  readonly timestamp: string;
}

export interface DashboardSnapshot {
  readonly filterLabel: string;
  readonly kpis: readonly DashboardKpiMetric[];
  readonly trendSeries: readonly LeadTrendPoint[];
  readonly sourceDistribution: readonly LeadSourceMetric[];
  readonly pipelineStages: readonly SalesPipelineStage[];
  readonly employeePerformance: readonly EmployeePerformanceRow[];
  readonly recentActivities: readonly DashboardActivityItem[];
}

