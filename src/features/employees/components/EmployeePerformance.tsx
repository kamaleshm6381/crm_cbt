"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import type {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";
import { CalendarRange, CheckCircle2, PhoneCall, Target } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ContentCard } from "@/components/layout/content-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type {
  EmployeeEnrichedRow,
  EmployeePerformanceDateFilter,
  EmployeePerformancePreset,
} from "../types/employee.types";

const PRESET_OPTIONS: ReadonlyArray<{
  readonly id: EmployeePerformancePreset;
  readonly label: string;
}> = [
  { id: "today", label: "Today" },
  { id: "this_week", label: "This Week" },
  { id: "this_month", label: "This Month" },
  { id: "custom", label: "Custom Range" },
];

export interface EmployeePerformanceSummary {
  readonly callsCompleted: number;
  readonly leadsAssigned: number;
  readonly leadsContacted: number;
  readonly meetingsScheduled: number;
  readonly convertedLeads: number;
  readonly conversionPct: number;
  readonly avgTargetAchievementPct: number;
}

export interface EmployeePerformanceChartPoint {
  readonly name: string;
  readonly fullName: string;
  readonly assignedLeads: number;
  readonly leadsContacted: number;
  readonly convertedLeads: number;
  readonly callsCompleted: number;
  readonly callTarget: number;
  readonly targetAchievementPct: number;
}

export interface EmployeePerformanceProps {
  readonly dateFilter: EmployeePerformanceDateFilter;
  readonly onDateFilterChange: (next: EmployeePerformanceDateFilter) => void;
  readonly performanceRows: readonly EmployeeEnrichedRow[];
  readonly summary: EmployeePerformanceSummary;
  readonly chartData: readonly EmployeePerformanceChartPoint[];
  readonly onSelectEmployee?: (row: EmployeeEnrichedRow) => void;
}

function EmployeeChartTooltip({
  active,
  payload,
  label,
}: Partial<TooltipContentProps<ValueType, NameType>>) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const firstPayload = payload[0]?.payload as
    | EmployeePerformanceChartPoint
    | undefined;
  const header = firstPayload?.fullName ?? (label ? String(label) : "");

  return (
    <div className="min-w-44 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-elevated">
      {header ? (
        <p className="mb-1.5 font-medium text-foreground">{header}</p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, index) => (
          <div
            key={`${String(entry.dataKey ?? index)}-${index}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: entry.color ?? "#2563EB" }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-foreground tabular-nums">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmployeePerformance({
  dateFilter,
  onDateFilterChange,
  performanceRows,
  summary,
  chartData,
  onSelectEmployee,
}: EmployeePerformanceProps) {
  const metricCards = [
    { label: "Calls Completed", value: summary.callsCompleted },
    { label: "Leads Assigned", value: summary.leadsAssigned },
    { label: "Leads Contacted", value: summary.leadsContacted },
    { label: "Meetings Scheduled", value: summary.meetingsScheduled },
    { label: "Converted Leads", value: summary.convertedLeads },
    { label: "Conversion %", value: `${summary.conversionPct}%` },
    {
      label: "Monthly Target Achievement",
      value: `${summary.avgTargetAchievementPct}%`,
    },
  ];

  return (
    <div className="space-y-4">
      <ContentCard
        title="Employee Performance Analytics"
        description="Track calls completed, pipeline progression, conversions, and monthly target attainment across date windows."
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
        <div className="space-y-5">
          {dateFilter.preset === "custom" ? (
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
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            {metricCards.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-background/50 p-3"
              >
                <p className="text-[11px] font-medium text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-1 font-heading text-lg font-semibold text-foreground tabular-nums">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </ContentCard>

      {chartData.length === 0 ? (
        <EmptyState
          title="No employee performance data"
          description="Add active employees or widen the selected date range to view charts."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <ContentCard
            title="Leads Assigned, Contacted & Converted"
            description="Pipeline output per sales representative in the selected window."
          >
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={[...chartData]}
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
                    content={(props) => <EmployeeChartTooltip {...props} />}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "12px", paddingBottom: "12px" }}
                  />
                  <Bar
                    dataKey="assignedLeads"
                    name="Assigned Leads"
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="leadsContacted"
                    name="Leads Contacted"
                    fill="#F59E0B"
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
            title="Calls Completed vs Monthly Call Target"
            description="Actual logged calls benchmarked against configured rep call quotas."
          >
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={[...chartData]}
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
                    content={(props) => <EmployeeChartTooltip {...props} />}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "12px", paddingBottom: "12px" }}
                  />
                  <Bar
                    dataKey="callsCompleted"
                    name="Calls Completed"
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="callTarget"
                    name="Monthly Call Target"
                    fill="#94A3B8"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ContentCard>
        </div>
      )}

      <ContentCard
        title="Individual Achievement Breakdown"
        description="Per-employee call output, meetings, conversion rate, and weighted target score."
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {performanceRows.map((row) => {
            const { employee, metrics } = row;
            const totalMeetings =
              metrics.meetingsScheduled + metrics.meetingsCompleted;

            return (
              <div
                key={employee.id}
                onClick={
                  onSelectEmployee ? () => onSelectEmployee(row) : undefined
                }
                role={onSelectEmployee ? "button" : undefined}
                tabIndex={onSelectEmployee ? 0 : undefined}
                onKeyDown={
                  onSelectEmployee
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onSelectEmployee(row);
                        }
                      }
                    : undefined
                }
                className={cn(
                  "flex flex-col gap-3 rounded-xl border border-border bg-background/50 p-4",
                  onSelectEmployee &&
                    "cursor-pointer transition-colors hover:border-primary/40 hover:bg-surface-subtle",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {employee.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {employee.designation} · {employee.employeeCode}
                    </p>
                  </div>
                  <Badge
                    variant="secondary"
                    className="shrink-0 font-semibold tabular-nums"
                  >
                    {metrics.overallTargetPct}% target
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg bg-surface p-2">
                    <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <PhoneCall className="size-3" /> Calls
                    </p>
                    <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                      {metrics.callsCompleted}
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface p-2">
                    <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <CheckCircle2 className="size-3" /> Conv.
                    </p>
                    <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                      {metrics.convertedLeads} ({metrics.conversionRate}%)
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface p-2">
                    <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Target className="size-3" /> Meetings
                    </p>
                    <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                      {totalMeetings}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      Assigned: {metrics.assignedLeads} · Contacted:{" "}
                      {metrics.leadsContacted}
                    </span>
                    <span className="tabular-nums">
                      {metrics.overallTargetPct}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        metrics.overallTargetPct >= 80
                          ? "bg-success"
                          : metrics.overallTargetPct >= 50
                            ? "bg-primary"
                            : "bg-amber-500",
                      )}
                      style={{
                        width: `${Math.min(100, Math.max(0, metrics.overallTargetPct))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ContentCard>
    </div>
  );
}

