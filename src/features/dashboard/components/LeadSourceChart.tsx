"use client";

import {
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { LoadingState } from "@/components/common/loading-state";
import { ContentCard } from "@/components/layout/content-card";
import type { LeadSourceMetric } from "../types/dashboard.types";
import { DashboardChartTooltip } from "./DashboardChartTooltip";

export interface LeadSourceChartProps {
  readonly data: readonly LeadSourceMetric[];
  readonly isLoading?: boolean;
}

export function LeadSourceChart({
  data,
  isLoading = false,
}: LeadSourceChartProps) {
  const totalLeads = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <ContentCard
      title="Lead Source Analytics"
      description="Lead acquisition breakdown by channel."
    >
      {isLoading ? (
        <LoadingState
          variant="inline"
          label="Loading source distribution..."
          className="h-72"
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="relative h-52 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={[...data]}
                  dataKey="count"
                  nameKey="source"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                />
                <Tooltip
                  content={(props) => <DashboardChartTooltip {...props} />}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Total
              </span>
              <span className="font-heading text-xl font-semibold text-foreground tabular-nums">
                {totalLeads.toLocaleString("en-US")}
              </span>
            </div>
          </div>

          <ul className="space-y-2 border-t border-border pt-3 text-xs">
            {data.map((item) => (
              <li
                key={item.source}
                className="flex items-center justify-between gap-2"
              >
                <span className="flex min-w-0 items-center gap-2 text-foreground">
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span className="truncate">{item.source}</span>
                </span>
                <span className="shrink-0 font-medium text-muted-foreground tabular-nums">
                  <strong className="font-semibold text-foreground">
                    {item.count}
                  </strong>{" "}
                  ({item.percentage}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ContentCard>
  );
}

