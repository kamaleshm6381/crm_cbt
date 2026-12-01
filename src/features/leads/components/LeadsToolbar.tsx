"use client";

import { Calendar, RotateCcw } from "lucide-react";
import { FilterDropdown, type FilterOption } from "@/components/common/filter-dropdown";
import { SearchInput } from "@/components/common/search-input";
import { Toolbar } from "@/components/layout/toolbar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LEAD_MANAGEMENT_SOURCES,
  LEAD_STATUSES,
  type LeadDateFilterPreset,
  type LeadEmployee,
  type LeadFilterState,
  type LeadManagementSource,
  type LeadStatus,
} from "../types/lead.types";

const DATE_PRESET_OPTIONS: ReadonlyArray<{
  readonly label: string;
  readonly value: LeadDateFilterPreset;
}> = [
  { label: "All Dates", value: "all" },
  { label: "Today", value: "today" },
  { label: "Last 7 days", value: "last_7_days" },
  { label: "Last 30 days", value: "last_30_days" },
  { label: "This Month", value: "this_month" },
];

export interface LeadsToolbarProps {
  readonly filters: LeadFilterState;
  readonly employees: readonly LeadEmployee[];
  readonly locationOptions: readonly FilterOption<string>[];
  readonly onFiltersChange: (next: LeadFilterState) => void;
  readonly onResetFilters: () => void;
}

export function LeadsToolbar({
  filters,
  employees,
  locationOptions,
  onFiltersChange,
  onResetFilters,
}: LeadsToolbarProps) {
  const statusOptions: FilterOption<LeadStatus>[] = LEAD_STATUSES.map(
    (status) => ({
      label: status,
      value: status,
    }),
  );

  const sourceOptions: FilterOption<LeadManagementSource>[] =
    LEAD_MANAGEMENT_SOURCES.map((source) => ({
      label: source,
      value: source,
    }));

  const employeeOptions: FilterOption<string>[] = [
    { label: "Unassigned", value: "__unassigned__" },
    ...employees.map((emp) => ({
      label: emp.name,
      value: emp.id,
    })),
  ];

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.statuses.length > 0 ||
    filters.sources.length > 0 ||
    filters.employeeIds.length > 0 ||
    filters.locations.length > 0 ||
    filters.datePreset !== "all";

  return (
    <Toolbar
      actions={
        hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-9 gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        ) : null
      }
    >
      <SearchInput
        value={filters.search}
        onValueChange={(search) => onFiltersChange({ ...filters, search })}
        placeholder="Search lead ID, business, phone..."
        className="w-full sm:w-64"
      />

      <FilterDropdown
        label="Status"
        options={statusOptions}
        selectedValues={filters.statuses}
        onChange={(statuses) => onFiltersChange({ ...filters, statuses })}
      />

      <FilterDropdown
        label="Employee"
        options={employeeOptions}
        selectedValues={filters.employeeIds}
        onChange={(employeeIds) => onFiltersChange({ ...filters, employeeIds })}
      />

      <FilterDropdown
        label="Source"
        options={sourceOptions}
        selectedValues={filters.sources}
        onChange={(sources) => onFiltersChange({ ...filters, sources })}
      />

      <FilterDropdown
        label="Location"
        options={locationOptions}
        selectedValues={filters.locations}
        onChange={(locations) => onFiltersChange({ ...filters, locations })}
      />

      <Select
        items={DATE_PRESET_OPTIONS.map((item) => ({
          label: item.label,
          value: item.value,
        }))}
        value={filters.datePreset}
        onValueChange={(value) => {
          if (value) {
            onFiltersChange({
              ...filters,
              datePreset: value as LeadDateFilterPreset,
            });
          }
        }}
      >
        <SelectTrigger className="h-9 w-full bg-surface sm:w-40">
          <Calendar
            className="mr-1.5 size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <SelectValue placeholder="Date range" />
        </SelectTrigger>
        <SelectContent>
          {DATE_PRESET_OPTIONS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Toolbar>
  );
}
