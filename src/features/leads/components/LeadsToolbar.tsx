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
  LEAD_ACTION_STATUSES,
  LEAD_MANAGEMENT_PRIORITIES,
  LEAD_MANAGEMENT_SOURCES,
  type LeadDateFilterPreset,
  type LeadEmployee,
  type LeadFilterState,
  type LeadManagementPriority,
  type LeadManagementSource,
  type LeadStatus,
} from "../types/lead.types";

const STATUS_OPTION_LABELS: Record<LeadStatus, string> = {
  NEW: "New Lead",
  FOLLOW_UP: "Follow-up",
  MEETING_SCHEDULED: "Meeting Scheduled",
  NOT_INTERESTED: "Not Interested",
  IN_FUTURE: "Future Lead",
  WRONG_NUMBER: "Invalid Leads",
  CONVERTED: "Converted",
};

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
  readonly allowedStatuses?: readonly LeadStatus[];
  readonly dueFilterLabel?: string;
  readonly dueFilterOptions?: readonly FilterOption<string>[];
  readonly selectedDueFilters?: readonly string[];
  readonly onDueFiltersChange?: (values: string[]) => void;
  readonly onFiltersChange: (next: LeadFilterState) => void;
  readonly onResetFilters: () => void;
}

export function LeadsToolbar({
  filters,
  employees,
  locationOptions,
  allowedStatuses,
  dueFilterLabel = "Due Status",
  dueFilterOptions,
  selectedDueFilters = [],
  onDueFiltersChange,
  onFiltersChange,
  onResetFilters,
}: LeadsToolbarProps) {
  const showStatusFilter =
    !allowedStatuses || allowedStatuses.length > 1;
  const showDueFilter =
    Boolean(dueFilterOptions && dueFilterOptions.length > 0 && onDueFiltersChange);

  const statusPool: readonly LeadStatus[] =
    allowedStatuses && allowedStatuses.length > 0
      ? allowedStatuses
      : ["NEW", ...LEAD_ACTION_STATUSES];

  const statusOptions: FilterOption<LeadStatus>[] = statusPool.map(
    (status) => ({
      label: STATUS_OPTION_LABELS[status],
      value: status,
    }),
  );

  const sourceOptions: FilterOption<LeadManagementSource>[] =
    LEAD_MANAGEMENT_SOURCES.map((source) => ({
      label: source,
      value: source,
    }));

  const priorityOptions: FilterOption<LeadManagementPriority>[] =
    LEAD_MANAGEMENT_PRIORITIES.map((priority) => ({
      label: priority,
      value: priority,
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
    (showStatusFilter && filters.statuses.length > 0) ||
    (showDueFilter && selectedDueFilters.length > 0) ||
    filters.priorities.length > 0 ||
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

      {showStatusFilter ? (
        <FilterDropdown
          label="Status"
          options={statusOptions}
          selectedValues={filters.statuses}
          onChange={(statuses) => onFiltersChange({ ...filters, statuses })}
        />
      ) : null}

      {showDueFilter && dueFilterOptions && onDueFiltersChange ? (
        <FilterDropdown
          label={dueFilterLabel}
          options={dueFilterOptions}
          selectedValues={selectedDueFilters}
          onChange={onDueFiltersChange}
        />
      ) : null}

      <FilterDropdown
        label="Priority"
        options={priorityOptions}
        selectedValues={filters.priorities}
        onChange={(priorities) => onFiltersChange({ ...filters, priorities })}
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
