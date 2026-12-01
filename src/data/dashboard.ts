import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
} from "date-fns";
import type {
  DashboardActivityItem,
  DashboardDateFilter,
  DashboardDateRangePreset,
  DashboardKpiMetric,
  DashboardLeadSourceName,
  DashboardPipelineStageName,
  DashboardSnapshot,
  EmployeePerformanceRow,
  LeadSourceMetric,
  LeadTrendPoint,
  SalesPipelineStage,
} from "@/features/dashboard/types/dashboard.types";
import type { StatusTone } from "@/types";

export const DASHBOARD_DATE_PRESET_OPTIONS: ReadonlyArray<{
  readonly label: string;
  readonly value: DashboardDateRangePreset;
}> = [
  { label: "Today", value: "today" },
  { label: "Last 7 days", value: "last_7_days" },
  { label: "Last 30 days", value: "last_30_days" },
  { label: "This month", value: "this_month" },
  { label: "Custom range", value: "custom" },
] as const;

export const DEFAULT_DASHBOARD_FILTER: DashboardDateFilter = {
  preset: "last_30_days",
  customFrom: "2026-10-12",
  customTo: "2026-11-11",
};

const SOURCE_COLORS: Record<DashboardLeadSourceName, string> = {
  "Google Maps": "#2563EB",
  Website: "#16A34A",
  Instagram: "#7C3AED",
  Referrals: "#F59E0B",
  "Manual Collection": "#64748B",
};

const PIPELINE_META: Record<
  DashboardPipelineStageName,
  { readonly fill: string; readonly tone: StatusTone }
> = {
  New: { fill: "#2563EB", tone: "info" },
  Contacted: { fill: "#0284C7", tone: "default" },
  Interested: { fill: "#7C3AED", tone: "default" },
  "Follow-up": { fill: "#F59E0B", tone: "warning" },
  Converted: { fill: "#16A34A", tone: "success" },
  "Not Interested": { fill: "#DC2626", tone: "danger" },
};

const BASE_ACTIVITIES: readonly DashboardActivityItem[] = [
  {
    id: "act-1",
    type: "lead_converted",
    description: "Closed annual enterprise deal with Harborline Freight.",
    employeeName: "Maya Chen",
    timestamp: "2026-11-11T10:15:00Z",
  },
  {
    id: "act-2",
    type: "follow_up_scheduled",
    description: "Scheduled pricing review follow-up with Apex Precision Mfg.",
    employeeName: "Sofia Alvarez",
    timestamp: "2026-11-11T09:42:00Z",
  },
  {
    id: "act-3",
    type: "marked_interested",
    description: "Marked Northstar Logistics as interested after fleet demo.",
    employeeName: "Maya Chen",
    timestamp: "2026-11-11T08:50:00Z",
  },
  {
    id: "act-4",
    type: "customer_contacted",
    description: "Completed discovery call with Verdant Health Systems.",
    employeeName: "Liam O'Connor",
    timestamp: "2026-11-10T17:25:00Z",
  },
  {
    id: "act-5",
    type: "new_lead",
    description: "Added Cascade Cold Storage via Google Maps territory scan.",
    employeeName: "Sofia Alvarez",
    timestamp: "2026-11-10T15:10:00Z",
  },
  {
    id: "act-6",
    type: "marked_not_interested",
    description: "Marked Summit Textile Works not interested due to budget freeze.",
    employeeName: "Liam O'Connor",
    timestamp: "2026-11-10T11:30:00Z",
  },
];

const BASE_EMPLOYEES: ReadonlyArray<
  Omit<EmployeePerformanceRow, "conversionRate">
> = [
  {
    id: "emp-1",
    name: "Aarav Mehta",
    role: "Sales Manager",
    initials: "AM",
    assignedLeads: 96,
    callsCompleted: 142,
    followUpsCompleted: 64,
    convertedLeads: 29,
  },
  {
    id: "emp-2",
    name: "Maya Chen",
    role: "Account Executive",
    initials: "MC",
    assignedLeads: 118,
    callsCompleted: 186,
    followUpsCompleted: 82,
    convertedLeads: 34,
  },
  {
    id: "emp-3",
    name: "Liam O'Connor",
    role: "SDR",
    initials: "LO",
    assignedLeads: 144,
    callsCompleted: 238,
    followUpsCompleted: 91,
    convertedLeads: 25,
  },
  {
    id: "emp-4",
    name: "Sofia Alvarez",
    role: "Field Representative",
    initials: "SA",
    assignedLeads: 108,
    callsCompleted: 164,
    followUpsCompleted: 77,
    convertedLeads: 28,
  },
  {
    id: "emp-5",
    name: "Noah Brooks",
    role: "Account Executive",
    initials: "NB",
    assignedLeads: 84,
    callsCompleted: 121,
    followUpsCompleted: 53,
    convertedLeads: 19,
  },
  {
    id: "emp-6",
    name: "Priya Nair",
    role: "Field Representative",
    initials: "PN",
    assignedLeads: 92,
    callsCompleted: 135,
    followUpsCompleted: 61,
    convertedLeads: 22,
  },
];

function buildSourceDistribution(
  counts: Record<DashboardLeadSourceName, number>,
): readonly LeadSourceMetric[] {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const safeTotal = Math.max(total, 1);

  return (Object.keys(counts) as DashboardLeadSourceName[]).map((source) => {
    const count = counts[source];
    return {
      source,
      count,
      percentage: Math.round((count / safeTotal) * 1000) / 10,
      fill: SOURCE_COLORS[source],
    };
  });
}

function buildPipelineStages(
  counts: Record<DashboardPipelineStageName, number>,
): readonly SalesPipelineStage[] {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const safeTotal = Math.max(total, 1);

  return (Object.keys(counts) as DashboardPipelineStageName[]).map((stage) => {
    const count = counts[stage];
    const meta = PIPELINE_META[stage];
    return {
      stage,
      count,
      conversionShare: Math.round((count / safeTotal) * 1000) / 10,
      fill: meta.fill,
      tone: meta.tone,
    };
  });
}

function buildEmployeePerformance(scale: number): readonly EmployeePerformanceRow[] {
  return BASE_EMPLOYEES.map((emp) => {
    const assignedLeads = Math.max(4, Math.round(emp.assignedLeads * scale));
    const callsCompleted = Math.max(5, Math.round(emp.callsCompleted * scale));
    const followUpsCompleted = Math.max(
      2,
      Math.round(emp.followUpsCompleted * scale),
    );
    const convertedLeads = Math.max(1, Math.round(emp.convertedLeads * scale));
    const conversionRate =
      Math.round((convertedLeads / Math.max(assignedLeads, 1)) * 1000) / 10;

    return {
      ...emp,
      assignedLeads,
      callsCompleted,
      followUpsCompleted,
      convertedLeads,
      conversionRate,
    };
  });
}

function buildTrendSeries(days: number, anchorEndDate: Date): readonly LeadTrendPoint[] {
  const count = Math.min(Math.max(days, 1), 15);
  const stepDays = days > 15 ? Math.ceil(days / 15) : 1;
  const startDate = addDays(anchorEndDate, -(count - 1) * stepDays);

  return Array.from({ length: count }).map((_, index) => {
    const current = addDays(startDate, index * stepDays);
    const wave = (index % 5) * 4 + (index % 3) * 3;
    const generated = Math.round((18 + wave + index * 1.3) * (stepDays > 1 ? stepDays * 0.85 : 1));
    const contacted = Math.round(generated * 0.72);
    const converted = Math.max(2, Math.round(generated * 0.24));

    return {
      dateLabel:
        days === 1
          ? "Today"
          : format(current, "MMM d"),
      isoDate: format(current, "yyyy-MM-dd"),
      generated,
      contacted,
      converted,
    };
  });
}

function buildHourlyTodayTrend(): readonly LeadTrendPoint[] {
  const slots = [
    { label: "09:00", generated: 6, contacted: 4, converted: 1 },
    { label: "11:00", generated: 11, contacted: 8, converted: 2 },
    { label: "13:00", generated: 8, contacted: 7, converted: 2 },
    { label: "15:00", generated: 14, contacted: 10, converted: 3 },
    { label: "17:00", generated: 9, contacted: 7, converted: 2 },
  ];

  return slots.map((slot) => ({
    dateLabel: slot.label,
    isoDate: "2026-11-11",
    generated: slot.generated,
    contacted: slot.contacted,
    converted: slot.converted,
  }));
}

function buildKpis(
  totals: {
    readonly totalLeads: number;
    readonly callsToday: number;
    readonly pendingFollowUps: number;
    readonly convertedLeads: number;
  },
  comparisonLabel: string,
  trends: {
    readonly totalLeads: { value: string; direction: "up" | "down" | "neutral" };
    readonly callsToday: { value: string; direction: "up" | "down" | "neutral" };
    readonly pendingFollowUps: { value: string; direction: "up" | "down" | "neutral" };
    readonly convertedLeads: { value: string; direction: "up" | "down" | "neutral" };
  },
): readonly DashboardKpiMetric[] {
  return [
    {
      id: "totalLeads",
      title: "Total Leads",
      value: totals.totalLeads,
      trendValue: trends.totalLeads.value,
      trendDirection: trends.totalLeads.direction,
      comparisonLabel,
      description: "Active leads in selected period",
    },
    {
      id: "callsToday",
      title: "Calls Today",
      value: totals.callsToday,
      trendValue: trends.callsToday.value,
      trendDirection: trends.callsToday.direction,
      comparisonLabel: "vs daily avg",
      description: "Completed outbound & callback calls",
    },
    {
      id: "pendingFollowUps",
      title: "Pending Follow-ups",
      value: totals.pendingFollowUps,
      trendValue: trends.pendingFollowUps.value,
      trendDirection: trends.pendingFollowUps.direction,
      comparisonLabel,
      description: "Scheduled & due reminders",
    },
    {
      id: "convertedLeads",
      title: "Converted Leads",
      value: totals.convertedLeads,
      trendValue: trends.convertedLeads.value,
      trendDirection: trends.convertedLeads.direction,
      comparisonLabel,
      description: "Qualified deals closed-won",
    },
  ];
}

const PRESET_SNAPSHOTS: Record<
  Exclude<DashboardDateRangePreset, "custom">,
  DashboardSnapshot
> = {
  today: {
    filterLabel: "Today",
    kpis: buildKpis(
      {
        totalLeads: 48,
        callsToday: 84,
        pendingFollowUps: 19,
        convertedLeads: 10,
      },
      "vs yesterday",
      {
        totalLeads: { value: "+9.1%", direction: "up" },
        callsToday: { value: "+14.2%", direction: "up" },
        pendingFollowUps: { value: "-5.0%", direction: "down" },
        convertedLeads: { value: "+11.1%", direction: "up" },
      },
    ),
    trendSeries: buildHourlyTodayTrend(),
    sourceDistribution: buildSourceDistribution({
      "Google Maps": 16,
      Website: 14,
      Instagram: 8,
      Referrals: 6,
      "Manual Collection": 4,
    }),
    pipelineStages: buildPipelineStages({
      New: 14,
      Contacted: 12,
      Interested: 8,
      "Follow-up": 6,
      Converted: 5,
      "Not Interested": 3,
    }),
    employeePerformance: buildEmployeePerformance(0.14),
    recentActivities: BASE_ACTIVITIES.slice(0, 4),
  },
  last_7_days: {
    filterLabel: "Last 7 days",
    kpis: buildKpis(
      {
        totalLeads: 194,
        callsToday: 84,
        pendingFollowUps: 34,
        convertedLeads: 46,
      },
      "vs previous 7 days",
      {
        totalLeads: { value: "+12.8%", direction: "up" },
        callsToday: { value: "+14.2%", direction: "up" },
        pendingFollowUps: { value: "-3.2%", direction: "down" },
        convertedLeads: { value: "+15.0%", direction: "up" },
      },
    ),
    trendSeries: buildTrendSeries(7, parseISO("2026-11-11")),
    sourceDistribution: buildSourceDistribution({
      "Google Maps": 64,
      Website: 52,
      Instagram: 34,
      Referrals: 26,
      "Manual Collection": 18,
    }),
    pipelineStages: buildPipelineStages({
      New: 48,
      Contacted: 44,
      Interested: 31,
      "Follow-up": 25,
      Converted: 31,
      "Not Interested": 15,
    }),
    employeePerformance: buildEmployeePerformance(0.32),
    recentActivities: BASE_ACTIVITIES,
  },
  last_30_days: {
    filterLabel: "Last 30 days",
    kpis: buildKpis(
      {
        totalLeads: 642,
        callsToday: 84,
        pendingFollowUps: 58,
        convertedLeads: 157,
      },
      "vs prior 30 days",
      {
        totalLeads: { value: "+18.4%", direction: "up" },
        callsToday: { value: "+14.2%", direction: "up" },
        pendingFollowUps: { value: "+4.5%", direction: "up" },
        convertedLeads: { value: "+21.6%", direction: "up" },
      },
    ),
    trendSeries: buildTrendSeries(30, parseISO("2026-11-11")),
    sourceDistribution: buildSourceDistribution({
      "Google Maps": 212,
      Website: 174,
      Instagram: 112,
      Referrals: 86,
      "Manual Collection": 58,
    }),
    pipelineStages: buildPipelineStages({
      New: 148,
      Contacted: 136,
      Interested: 98,
      "Follow-up": 74,
      Converted: 129,
      "Not Interested": 57,
    }),
    employeePerformance: buildEmployeePerformance(1),
    recentActivities: BASE_ACTIVITIES,
  },
  this_month: {
    filterLabel: "This month",
    kpis: buildKpis(
      {
        totalLeads: 278,
        callsToday: 84,
        pendingFollowUps: 41,
        convertedLeads: 68,
      },
      "vs last month pace",
      {
        totalLeads: { value: "+10.3%", direction: "up" },
        callsToday: { value: "+14.2%", direction: "up" },
        pendingFollowUps: { value: "0.0%", direction: "neutral" },
        convertedLeads: { value: "+13.3%", direction: "up" },
      },
    ),
    trendSeries: buildTrendSeries(11, parseISO("2026-11-11")),
    sourceDistribution: buildSourceDistribution({
      "Google Maps": 92,
      Website: 76,
      Instagram: 49,
      Referrals: 37,
      "Manual Collection": 24,
    }),
    pipelineStages: buildPipelineStages({
      New: 66,
      Contacted: 59,
      Interested: 44,
      "Follow-up": 34,
      Converted: 52,
      "Not Interested": 23,
    }),
    employeePerformance: buildEmployeePerformance(0.45),
    recentActivities: BASE_ACTIVITIES,
  },
};

export function getDashboardSnapshot(
  filter: DashboardDateFilter,
): DashboardSnapshot {
  if (filter.preset !== "custom") {
    return PRESET_SNAPSHOTS[filter.preset];
  }

  const parsedFrom = parseISO(filter.customFrom);
  const parsedTo = parseISO(filter.customTo);

  if (!isValid(parsedFrom) || !isValid(parsedTo)) {
    return PRESET_SNAPSHOTS.last_30_days;
  }

  const rawDays = differenceInCalendarDays(parsedTo, parsedFrom) + 1;
  const days = Math.max(1, Math.min(rawDays, 90));
  const scale = Math.max(0.15, days / 30);

  const totalLeads = Math.round(642 * scale);
  const pendingFollowUps = Math.max(8, Math.round(58 * scale));
  const convertedLeads = Math.max(4, Math.round(157 * scale));

  const label = `${format(parsedFrom, "MMM d")} – ${format(parsedTo, "MMM d, yyyy")}`;

  return {
    filterLabel: label,
    kpis: buildKpis(
      {
        totalLeads,
        callsToday: 84,
        pendingFollowUps,
        convertedLeads,
      },
      "vs prior period",
      {
        totalLeads: { value: "+15.2%", direction: "up" },
        callsToday: { value: "+14.2%", direction: "up" },
        pendingFollowUps: { value: "-2.1%", direction: "down" },
        convertedLeads: { value: "+17.4%", direction: "up" },
      },
    ),
    trendSeries: buildTrendSeries(days, parsedTo),
    sourceDistribution: buildSourceDistribution({
      "Google Maps": Math.round(212 * scale),
      Website: Math.round(174 * scale),
      Instagram: Math.round(112 * scale),
      Referrals: Math.round(86 * scale),
      "Manual Collection": Math.max(3, Math.round(58 * scale)),
    }),
    pipelineStages: buildPipelineStages({
      New: Math.round(148 * scale),
      Contacted: Math.round(136 * scale),
      Interested: Math.round(98 * scale),
      "Follow-up": Math.round(74 * scale),
      Converted: Math.round(129 * scale),
      "Not Interested": Math.max(2, Math.round(57 * scale)),
    }),
    employeePerformance: buildEmployeePerformance(scale),
    recentActivities: BASE_ACTIVITIES,
  };
}

