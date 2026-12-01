"use client";

import type { TooltipContentProps } from "recharts";
import type {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";

export interface DashboardChartTooltipProps
  extends Partial<TooltipContentProps<ValueType, NameType>> {
  readonly valueSuffix?: string;
}

export function DashboardChartTooltip({
  active,
  payload,
  label,
  valueSuffix = "",
}: DashboardChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const firstItem = payload[0];
  const resolvedLabel =
    label !== undefined && label !== ""
      ? String(label)
      : firstItem?.name !== undefined
        ? String(firstItem.name)
        : "";

  return (
    <div className="min-w-36 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-elevated">
      {resolvedLabel ? (
        <p className="mb-1.5 font-medium text-foreground">{resolvedLabel}</p>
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
              : "var(--primary)");

          const displayName =
            entry.name !== undefined ? String(entry.name) : "Value";
          const displayValue =
            entry.value !== undefined ? String(entry.value) : "0";

          return (
            <div
              key={`${displayName}-${index}`}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: swatchColor }}
                />
                <span>{displayName}</span>
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {displayValue}
                {valueSuffix}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

