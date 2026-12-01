"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, CalendarRange } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ContentCard } from "@/components/layout/content-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  CallAnalyticsDateFilter,
  CallAnalyticsPreset,
  CallDailyTrendPoint,
  CallHistoryOverviewStats,
  CallOutcomeChartPoint,
  EmployeeCallStatRow,
} from "../types/call-history.types";
import { CallChartTooltip, CallOutcomeChart } from "./CallOutcomeChart";

const PRESET_OPTIONS: ReadonlyArray<{
  readonly id: CallAnalyticsPreset;
  readonly label: string;
}> = [
  { id: "today", label: "Today" },
  { id: "this_week", label: "This Week" },
  { id: "this_month", label: "This Month" },
  { id: "last_month", label: "Last Month" },
  { id: "custom", label: "Custom Range" },
];

export interface CallAnalyticsProps {
  readonly dateFilter: CallAnalyticsDateFilter;
  readonly onDateFilterChange: (next: CallAnalyticsDateFilter) => void;
  readonly rangeError: string | null;
  readonly periodSummary: CallHistoryOverviewStats;
  readonly dailyTrend: readonly CallDailyTrendPoint[];
  readonly outcomeDistribution: readonly CallOutcomeChartPoint[];
  readonly employeeStats: readonly EmployeeCallStatRow[];
}

export function CallAnalytics({
  dateFilter,
  onDateFilterChange,
  rangeError,
  periodSummary,
  dailyTrend,
  outcomeDistribution,
  employeeStats,
}: CallAnalyticsProps) {
  const employeeChartData = employeeStats.map((row) => ({
    name: row.employeeName.split(" ")[0] ?? row.employeeName,
    fullName: row.employeeName,
    totalCalls: row.totalCalls,
    connectedCalls: row.connectedCalls,
    convertedLeads: row.convertedLeads,
  }));

  const periodTiles = [
    { label: "Period Calls", value: periodSummary.totalCalls },
    { label: "Connected", value: periodSummary.connectedCalls },
    { label: "Not Answered", value: periodSummary.notAnsweredCalls },
    { label: "Follow-ups", value: periodSummary.followUpsGenerated },
    { label: "Converted", value: periodSummary.convertedLeadsCount },
    {
      label: "Avg Duration",
      value: `${periodSummary.averageDurationMinutes}m`,
    },
  ];

  return (
    <div className="space-y-4">
      <ContentCard
        title="Call Analytics & Trends"
        description="Analyze daily call volume, employee call productivity, outcome split, connection ratios, and follow-up generation from live call logs."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_OPTIONS.map((preset) => (
              <Button
                key={preset.id}
                type="button"
                size="sm"
                variant={
                  dateFilter.preset === preset.id ? "default" : "outline"
                }
                onClick={() =>
                  onDateFilterChange({
                    ...dateFilter,
                    preset: preset.id,
                  })
                }
                className="h-8 px-2.5 text-xs"
              >
                {preset.label}
              </Button>
            ))}
          </div>
        }
      >
        <div className="space-y-4">
          {dateFilter.preset === "custom" ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background/50 p-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <CalendarRange className="size-3.5" />
                  Custom Range:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    From
                    <Input
                      type="date"
                      value={dateFilter.customFrom}
                      onChange={(event) =>
                        onDateFilterChange({
                          ...dateFilter,
                          customFrom: event.target.value,
                        })
                      }
                      className="h-8 w-36 bg-surface text-xs"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    To
                    <Input
                      type="date"
                      value={dateFilter.customTo}
                      onChange={(event) =>
                        onDateFilterChange({
                          ...dateFilter,
                          customTo: event.target.value,
                        })
                      }
                      className="h-8 w-36 bg-surface text-xs"
                    />
                  </label>
                </div>
              </div>
              {rangeError ? (
                <p className="inline-flex items-center gap-1.5 text-xs text-danger">
                  <AlertCircle className="size-3.5" />
                  {rangeError}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {periodTiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-xl border border-border bg-background/50 p-3"
              >
                <p className="text-[11px] font-medium text-muted-foreground">
                  {tile.label}
                </p>
                <p className="mt-1 font-heading text-lg font-semibold text-foreground tabular-nums">
                  {tile.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </ContentCard>

      {periodSummary.totalCalls === 0 ? (
        <EmptyState
          title="No call activity recorded in this window"
          description="Select This Month or widen the date range to inspect charts across your organization's call logs."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <ContentCard
                title="Daily Call Trend"
                description="Daily volume of logged calls and connected conversations."
              >
                <div className="h-72 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <AreaChart
                      data={[...dailyTrend]}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="dateLabel"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                        dy={6}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                      />
                      <Tooltip
                        content={(props) => <CallChartTooltip {...props} />}
                      />
                      <Legend
                        verticalAlign="top"
                        align="right"
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: "12px", paddingBottom: "12px" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="totalCalls"
                        name="Total Calls"
                        stroke="#2563EB"
                        fill="#2563EB"
                        fillOpacity={0.14}
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="connectedCalls"
                        name="Connected Calls"
                        stroke="#16A34A"
                        fill="#16A34A"
                        fillOpacity={0.1}
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </ContentCard>
            </div>

            <div className="min-w-0 lg:col-span-4">
              <CallOutcomeChart data={outcomeDistribution} />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ContentCard
              title="Employee-wise Call Performance"
              description="Total calls, connected calls, and conversions per representative."
            >
              <div className="h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={employeeChartData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                      dy={6}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    />
                    <Tooltip
                      content={(props) => <CallChartTooltip {...props} />}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "12px", paddingBottom: "12px" }}
                    />
                    <Bar
                      dataKey="totalCalls"
                      name="Total Calls"
                      fill="#2563EB"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="connectedCalls"
                      name="Connected Calls"
                      fill="#0EA5E9"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="convertedLeads"
                      name="Converted Leads"
                      fill="#16A34A"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ContentCard>

            <ContentCard
              title="Connected vs Not Answered"
              description="Daily comparison of reached calls vs wrong / unreachable numbers."
            >
              <div className="h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={[...dailyTrend]}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="dateLabel"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                      dy={6}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    />
                    <Tooltip
                      content={(props) => <CallChartTooltip {...props} />}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "12px", paddingBottom: "12px" }}
                    />
                    <Bar
                      dataKey="connectedCalls"
                      name="Connected"
                      fill="#16A34A"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="notAnsweredCalls"
                      name="Not Answered"
                      fill="#DC2626"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ContentCard>
          </div>

          <ContentCard
            title="Follow-up Generation Trend"
            description="Callbacks and scheduled follow-ups generated directly from customer calls."
          >
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={[...dailyTrend]}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="dateLabel"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    dy={6}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  />
                  <Tooltip
                    content={(props) => <CallChartTooltip {...props} />}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "12px", paddingBottom: "12px" }}
                  />
                  <Bar
                    dataKey="followUpsGenerated"
                    name="Follow-ups Generated"
                    fill="#F59E0B"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ContentCard>
        </div>
      )}
    </div>
  );
}

