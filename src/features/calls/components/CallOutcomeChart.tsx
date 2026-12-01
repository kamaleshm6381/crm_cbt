"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { TooltipContentProps } from "recharts";
import type {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";
import { EmptyState } from "@/components/common/empty-state";
import { ContentCard } from "@/components/layout/content-card";
import type { CallOutcomeChartPoint } from "../types/call-history.types";
import { CallOutcomeBadge } from "./CallOutcomeBadge";

export function CallChartTooltip({
  active,
  payload,
  label,
}: Partial<TooltipContentProps<ValueType, NameType>>) {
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
    <div className="min-w-40 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-elevated">
      {header ? (
        <p className="mb-1.5 font-medium text-foreground">{header}</p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, index) => {
          const swatchColor =
            entry.color ??
            (typeof entry.payload === "object" &&
            entry.payload !== null &&
            "fill" in entry.payload &&
            typeof entry.payload.fill === "string"
              ? entry.payload.fill
              : "#2563EB");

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
                {entry.name}
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {entry.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface CallOutcomeChartProps {
  readonly data: readonly CallOutcomeChartPoint[];
}

export function CallOutcomeChart({ data }: CallOutcomeChartProps) {
  const nonZero = data.filter((item) => item.count > 0);
  const totalCalls = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <ContentCard
      title="Call Outcome Distribution"
      description="Outcome breakdown using single-source CRM call statuses."
    >
      {totalCalls === 0 ? (
        <EmptyState
          compact
          title="No calls in selected range"
          description="Widen the date filter to view call outcome proportions."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="relative h-52 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={[...nonZero]}
                  dataKey="count"
                  nameKey="outcome"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                />
                <Tooltip
                  content={(props) => <CallChartTooltip {...props} />}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Calls
              </span>
              <span className="font-heading text-2xl font-semibold text-foreground tabular-nums">
                {totalCalls}
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-border/70 pt-3">
            {data.map((item) => (
              <div
                key={item.outcome}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.fill }}
                  />
                  <CallOutcomeBadge outcome={item.outcome} />
                </div>
                <span className="font-medium text-foreground tabular-nums">
                  {item.count}{" "}
                  <span className="text-muted-foreground">
                    ({item.percentage}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </ContentCard>
  );
}

