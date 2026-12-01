"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LoadingState } from "@/components/common/loading-state";
import { StatusBadge } from "@/components/common/status-badge";
import { ContentCard } from "@/components/layout/content-card";
import type { SalesPipelineStage } from "../types/dashboard.types";
import { DashboardChartTooltip } from "./DashboardChartTooltip";

export interface SalesPipelineChartProps {
  readonly data: readonly SalesPipelineStage[];
  readonly isLoading?: boolean;
}

export function SalesPipelineChart({
  data,
  isLoading = false,
}: SalesPipelineChartProps) {
  const convertedCount =
    data.find((stage) => stage.stage === "Converted")?.count ?? 0;
  const totalCount = data.reduce((sum, stage) => sum + stage.count, 0);
  const overallConversionRate =
    totalCount > 0 ? Math.round((convertedCount / totalCount) * 1000) / 10 : 0;

  return (
    <ContentCard
      title="Sales Pipeline"
      description="Lead count and conversion distribution across funnel stages."
      actions={
        <StatusBadge tone="success" size="sm" dot>
          {overallConversionRate}% Conversion
        </StatusBadge>
      }
    >
      {isLoading ? (
        <LoadingState
          variant="inline"
          label="Loading pipeline stages..."
          className="h-72"
        />
      ) : (
        <div className="space-y-4">
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={[...data]}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="var(--border)"
                />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  type="category"
                  dataKey="stage"
                  width={102}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--foreground)", fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface-subtle)", opacity: 0.6 }}
                  content={(props) => <DashboardChartTooltip {...props} />}
                />
                <Bar
                  dataKey="count"
                  name="Leads"
                  barSize={18}
                  radius={[0, 6, 6, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 sm:grid-cols-3 lg:grid-cols-6">
            {data.map((stage) => (
              <div
                key={stage.stage}
                className="rounded-lg border border-border bg-background/60 px-2.5 py-2"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: stage.fill }}
                  />
                  <span className="truncate text-[11px] font-medium text-muted-foreground">
                    {stage.stage}
                  </span>
                </div>
                <p className="mt-1 font-heading text-sm font-semibold text-foreground tabular-nums">
                  {stage.count}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({stage.conversionShare}%)
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </ContentCard>
  );
}

