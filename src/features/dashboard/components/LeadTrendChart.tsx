"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LoadingState } from "@/components/common/loading-state";
import { ContentCard } from "@/components/layout/content-card";
import type { LeadTrendPoint } from "../types/dashboard.types";
import { DashboardChartTooltip } from "./DashboardChartTooltip";

export interface LeadTrendChartProps {
  readonly data: readonly LeadTrendPoint[];
  readonly rangeLabel: string;
  readonly isLoading?: boolean;
}

export function LeadTrendChart({
  data,
  rangeLabel,
  isLoading = false,
}: LeadTrendChartProps) {
  return (
    <ContentCard
      title="Lead Analytics"
      description={`Generated, contacted, and converted leads (${rangeLabel}).`}
    >
      {isLoading ? (
        <LoadingState variant="inline" label="Loading lead trend..." className="h-72" />
      ) : (
        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={[...data]}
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
                content={(props) => <DashboardChartTooltip {...props} />}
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
                dataKey="generated"
                name="Generated"
                stroke="#6C5DD3"
                fill="#6C5DD3"
                fillOpacity={0.14}
                strokeWidth={2.5}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="contacted"
                name="Contacted"
                stroke="#4BA3FF"
                fill="#4BA3FF"
                fillOpacity={0.1}
                strokeWidth={2.5}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="converted"
                name="Converted"
                stroke="#FF9F7F"
                fill="#FF9F7F"
                fillOpacity={0.14}
                strokeWidth={2.5}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ContentCard>
  );
}

