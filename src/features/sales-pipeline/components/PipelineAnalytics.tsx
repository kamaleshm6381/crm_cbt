"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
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
import { AlertCircle, CalendarRange } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ContentCard } from "@/components/layout/content-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type {
  EmployeePipelinePerformanceRow,
  PipelineAnalyticsDateFilter,
  PipelineAnalyticsPreset,
  PipelineMonthlyConversionPoint,
  PipelineOverviewStats,
  PipelineRevenueTrendPoint,
  PipelineStageDistributionPoint,
  PipelineValueSummary,
} from "../types/pipeline.types";
import { formatInrCurrency } from "../utils/pipeline.utils";

const PRESET_OPTIONS: ReadonlyArray<{
  readonly id: PipelineAnalyticsPreset;
  readonly label: string;
}> = [
  { id: "this_week", label: "This Week" },
  { id: "this_month", label: "This Month" },
  { id: "last_month", label: "Last Month" },
  { id: "this_quarter", label: "This Quarter" },
  { id: "custom", label: "Custom Range" },
];

function PipelineAnalyticsTooltip({
  active,
  payload,
  label,
  valueKind = "count",
}: Partial<TooltipContentProps<ValueType, NameType>> & {
  readonly valueKind?: "count" | "currency" | "mixed";
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const firstItem = payload[0];
  const header =
    label !== undefined && label !== ""
      ? String(label)
      : firstItem?.name !== undefined
        ? String(firstItem.name)
        : "";

  return (
    <div className="min-w-44 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-elevated">
      {header ? (
        <p className="mb-1.5 font-medium text-foreground">{header}</p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, index) => {
          const swatchColor =
            entry.color ??
            (typeof entry.payload === "object" &&
            entry.payload !== null &&
            "colorHex" in entry.payload &&
            typeof entry.payload.colorHex === "string"
              ? entry.payload.colorHex
              : "#2563EB");

          const rawVal = Number(entry.value ?? 0);
          const nameStr = String(entry.name ?? "");
          const isCurrencySeries =
            valueKind === "currency" ||
            nameStr.toLowerCase().includes("value") ||
            nameStr.toLowerCase().includes("revenue");
          const isPercentSeries = nameStr.includes("%");

          const formattedVal = isCurrencySeries
            ? formatInrCurrency(rawVal)
            : isPercentSeries
              ? `${rawVal}%`
              : rawVal;

          return (
            <div
              key={`${String(entry.dataKey ?? index)}-${index}`}
              className="flex items-center justify-between gap-4"
            >
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: swatchColor }}
                />
                {nameStr}
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {formattedVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface PipelineAnalyticsProps {
  readonly dateFilter: PipelineAnalyticsDateFilter;
  readonly onDateFilterChange: (next: PipelineAnalyticsDateFilter) => void;
  readonly rangeError: string | null;
  readonly resolvedRange: { readonly fromDate: string; readonly toDate: string };
  readonly periodOverview: PipelineOverviewStats;
  readonly periodValueSummary: PipelineValueSummary;
  readonly stageDistribution: readonly PipelineStageDistributionPoint[];
  readonly monthlyConversionTrend: readonly PipelineMonthlyConversionPoint[];
  readonly employeePerformance: readonly EmployeePipelinePerformanceRow[];
  readonly revenueTrend: readonly PipelineRevenueTrendPoint[];
}

export function PipelineAnalytics({
  dateFilter,
  onDateFilterChange,
  rangeError,
  resolvedRange,
  periodOverview,
  periodValueSummary,
  stageDistribution,
  monthlyConversionTrend,
  employeePerformance,
  revenueTrend,
}: PipelineAnalyticsProps) {
  const nonEmptyDistribution = stageDistribution.filter(
    (point) => point.count > 0,
  );

  return (
    <div className="space-y-5">
      <ContentCard
        title="Sales Analytics Timeframe"
        description={`Real CRM pipeline analytics computed from leads and opportunities (${resolvedRange.fromDate} to ${resolvedRange.toDate}).`}
        actions={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="outline" className="tabular-nums">
              Period Leads: {periodOverview.totalPipelineLeads}
            </Badge>
            <Badge variant="secondary" className="tabular-nums">
              Closed Won: {formatInrCurrency(periodValueSummary.convertedRevenueInr)}
            </Badge>
          </div>
        }
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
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
                className="h-8 text-xs"
              >
                {preset.label}
              </Button>
            ))}
          </div>

          {dateFilter.preset === "custom" ? (
            <div className="flex flex-wrap items-center gap-2">
              <CalendarRange
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="date"
                aria-label="Custom range start date"
                value={dateFilter.customFrom}
                onChange={(event) =>
                  onDateFilterChange({
                    ...dateFilter,
                    customFrom: event.target.value,
                  })
                }
                className="h-8 w-36 bg-surface text-xs"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                aria-label="Custom range end date"
                value={dateFilter.customTo}
                onChange={(event) =>
                  onDateFilterChange({
                    ...dateFilter,
                    customTo: event.target.value,
                  })
                }
                className="h-8 w-36 bg-surface text-xs"
              />
            </div>
          ) : null}
        </div>

        {rangeError ? (
          <p
            role="alert"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-danger"
          >
            <AlertCircle className="size-3.5" aria-hidden="true" />
            {rangeError}
          </p>
        ) : null}
      </ContentCard>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. Sales Pipeline Distribution */}
        <ContentCard
          title="1. Sales Pipeline Distribution"
          description="Percentage and deal count split across active and terminal sales stages."
        >
          {nonEmptyDistribution.length === 0 ? (
            <EmptyState
              title="No pipeline records in selected range"
              description="Adjust the analytics date range to inspect stage distribution."
            />
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={[...nonEmptyDistribution]}
                      dataKey="count"
                      nameKey="label"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={3}
                      isAnimationActive={false}
                    >
                      {nonEmptyDistribution.map((entry) => (
                        <Cell key={entry.stage} fill={entry.colorHex} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={(props) => (
                        <PipelineAnalyticsTooltip {...props} valueKind="count" />
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs">
                {nonEmptyDistribution.map((item) => (
                  <div
                    key={item.stage}
                    className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-surface-subtle/40 px-2.5 py-1.5"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2 truncate">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      <span className="truncate text-foreground">
                        {item.label}
                      </span>
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ContentCard>

        {/* 2. Stage-wise Lead Count */}
        <ContentCard
          title="2. Stage-wise Lead Count"
          description="Lead volume distribution across all 9 pipeline stages."
        >
          {stageDistribution.every((p) => p.count === 0) ? (
            <EmptyState
              title="No leads in selected range"
              description="Try expanding the date preset."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={[...stageDistribution]}
                  margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10 }}
                    interval={0}
                    angle={-22}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    content={(props) => (
                      <PipelineAnalyticsTooltip {...props} valueKind="count" />
                    )}
                  />
                  <Bar
                    dataKey="count"
                    name="Leads"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  >
                    {stageDistribution.map((entry) => (
                      <Cell key={entry.stage} fill={entry.colorHex} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ContentCard>

        {/* 3. Monthly Conversion Trend */}
        <ContentCard
          title="3. Monthly Conversion Trend"
          description="Total created opportunities vs closed-won conversions by intake month."
        >
          {monthlyConversionTrend.length === 0 ? (
            <EmptyState
              title="No monthly trend data"
              description="No opportunities matched the selected date range."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={[...monthlyConversionTrend]}
                  margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    content={(props) => (
                      <PipelineAnalyticsTooltip {...props} valueKind="mixed" />
                    )}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    type="monotone"
                    dataKey="totalCreated"
                    name="Opportunities Created"
                    stroke="#2563EB"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="convertedCount"
                    name="Converted Leads"
                    stroke="#16A34A"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="lostCount"
                    name="Lost"
                    stroke="#DC2626"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </ContentCard>

        {/* 4. Employee-wise Conversion Performance */}
        <ContentCard
          title="4. Employee-wise Conversion Performance"
          description="Comparison of open vs converted opportunities per sales owner."
        >
          {employeePerformance.length === 0 ? (
            <EmptyState
              title="No employee pipeline activity"
              description="No assigned employee opportunities found in this period."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={[...employeePerformance]}
                  margin={{ top: 10, right: 12, left: -12, bottom: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="employeeName" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    content={(props) => (
                      <PipelineAnalyticsTooltip {...props} valueKind="mixed" />
                    )}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="activeOpportunities"
                    name="Active Opportunities"
                    fill="#2563EB"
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
                  <Bar
                    dataKey="lostLeads"
                    name="Lost"
                    fill="#DC2626"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ContentCard>

        {/* 5. Pipeline Value by Stage */}
        <ContentCard
          title="5. Pipeline Value by Stage (INR)"
          description="Gross deal value vs probability-weighted forecast per stage."
        >
          {stageDistribution.every((p) => p.dealValueInr === 0) ? (
            <EmptyState
              title="No pipeline value recorded"
              description="Update estimated deal values on opportunities to compare stage revenue."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={[...stageDistribution]}
                  margin={{ top: 10, right: 12, left: 8, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10 }}
                    interval={0}
                    angle={-22}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    tickFormatter={(v) =>
                      v >= 100000
                        ? `₹${(Number(v) / 100000).toFixed(1)}L`
                        : `₹${Math.round(Number(v) / 1000)}k`
                    }
                  />
                  <Tooltip
                    content={(props) => (
                      <PipelineAnalyticsTooltip {...props} valueKind="currency" />
                    )}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="dealValueInr"
                    name="Stage Value (INR)"
                    fill="#4F46E5"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="weightedValueInr"
                    name="Weighted Value (INR)"
                    fill="#0D9488"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ContentCard>

        {/* 6. Revenue Trend */}
        <ContentCard
          title="6. Revenue Trend (INR)"
          description="Expected open pipeline value, weighted forecast, and realized converted revenue by closing month."
        >
          {revenueTrend.length === 0 ? (
            <EmptyState
              title="No closing forecast data"
              description="Expected closing dates populate revenue trends."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart
                  data={[...revenueTrend]}
                  margin={{ top: 10, right: 12, left: 8, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    tickFormatter={(v) =>
                      v >= 100000
                        ? `₹${(Number(v) / 100000).toFixed(1)}L`
                        : `₹${Math.round(Number(v) / 1000)}k`
                    }
                  />
                  <Tooltip
                    content={(props) => (
                      <PipelineAnalyticsTooltip {...props} valueKind="currency" />
                    )}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area
                    type="monotone"
                    dataKey="potentialValueInr"
                    name="Open Pipeline Value (INR)"
                    stroke="#2563EB"
                    fill="#2563EB"
                    fillOpacity={0.14}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="weightedValueInr"
                    name="Weighted Value (INR)"
                    stroke="#7C3AED"
                    fill="#7C3AED"
                    fillOpacity={0.14}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="convertedRevenueInr"
                    name="Converted Revenue (INR)"
                    stroke="#16A34A"
                    fill="#16A34A"
                    fillOpacity={0.22}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ContentCard>
      </div>

      {/* Employee Pipeline Performance Summary Table */}
      <ContentCard
        title="Employee-wise Pipeline Value & Conversion Rate"
        description="Per-owner opportunity load, conversion performance, open weighted forecast, and closed-won revenue."
        noPadding
      >
        {employeePerformance.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No employee pipeline data"
              description="No opportunities matched the selected timeframe."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-y border-border bg-surface-subtle/60 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5 text-right">Total Leads</th>
                  <th className="px-4 py-2.5 text-right">Active Opps</th>
                  <th className="px-4 py-2.5 text-right">Converted</th>
                  <th className="px-4 py-2.5 text-right">Conversion Rate</th>
                  <th className="px-4 py-2.5 text-right">Open Value (INR)</th>
                  <th className="px-4 py-2.5 text-right">
                    Weighted Forecast
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    Converted Revenue
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {employeePerformance.map((row) => (
                  <tr key={row.employeeId} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">
                        {row.employeeName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {row.designation}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {row.totalLeads}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {row.activeOpportunities}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-success tabular-nums">
                      {row.convertedLeads}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                          row.conversionRatePct >= 25
                            ? "bg-success/10 text-success"
                            : "bg-secondary text-secondary-foreground",
                        )}
                      >
                        {row.conversionRatePct}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                      {formatInrCurrency(row.totalPipelineValueInr)}
                    </td>
                    <td className="px-4 py-3 text-right text-primary tabular-nums">
                      {formatInrCurrency(row.weightedValueInr)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-success tabular-nums">
                      {formatInrCurrency(row.convertedRevenueInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ContentCard>
    </div>
  );
}

