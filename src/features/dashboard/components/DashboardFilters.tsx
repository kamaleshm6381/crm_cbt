"use client";

import { Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DASHBOARD_DATE_PRESET_OPTIONS } from "@/data/dashboard";
import { cn } from "@/lib/utils";
import { dashboardFilterSchema } from "../schemas/dashboard.schema";
import type {
  DashboardDateFilter,
  DashboardDateRangePreset,
} from "../types/dashboard.types";

export interface DashboardFiltersProps {
  readonly value: DashboardDateFilter;
  readonly onChange: (nextFilter: DashboardDateFilter) => void;
  readonly className?: string;
}

export function DashboardFilters({
  value,
  onChange,
  className,
}: DashboardFiltersProps) {
  const validation = dashboardFilterSchema.safeParse(value);
  const errorMessage = !validation.success
    ? validation.error.issues[0]?.message
    : undefined;

  const selectItems = DASHBOARD_DATE_PRESET_OPTIONS.map((option) => ({
    label: option.label,
    value: option.value,
  }));

  const handlePresetChange = (nextPreset: string | null) => {
    if (!nextPreset) {
      return;
    }
    onChange({
      ...value,
      preset: nextPreset as DashboardDateRangePreset,
    });
  };

  return (
    <div className={cn("flex flex-col items-start gap-1.5 sm:items-end", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          items={selectItems}
          value={value.preset}
          onValueChange={handlePresetChange}
        >
          <SelectTrigger
            aria-label="Select date range"
            className="h-9 min-w-40 bg-surface shadow-xs"
          >
            <Calendar
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent align="end">
            {DASHBOARD_DATE_PRESET_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {value.preset === "custom" ? (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              aria-label="Custom start date"
              value={value.customFrom}
              max={value.customTo || undefined}
              onChange={(event) =>
                onChange({ ...value, customFrom: event.target.value })
              }
              className="h-9 w-36 bg-surface text-xs shadow-xs"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              aria-label="Custom end date"
              value={value.customTo}
              min={value.customFrom || undefined}
              onChange={(event) =>
                onChange({ ...value, customTo: event.target.value })
              }
              className="h-9 w-36 bg-surface text-xs shadow-xs"
            />
          </div>
        ) : null}
      </div>

      {errorMessage ? (
        <p role="alert" className="text-xs text-danger">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

