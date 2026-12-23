"use client";

import { useMemo } from "react";
import { AlertCircle, Check, RotateCcw } from "lucide-react";
import {
  FilterDropdown,
  type FilterOption,
} from "@/components/common/filter-dropdown";
import { SearchInput } from "@/components/common/search-input";
import { ContentCard } from "@/components/layout/content-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EmployeeRecord } from "@/features/employees/types/employee.types";
import {
  LEAD_ACTION_STATUSES,
  LEAD_MANAGEMENT_PRIORITIES,
  LEAD_MANAGEMENT_SOURCES,
  type LeadManagementPriority,
  type LeadManagementSource,
  type LeadStatus,
} from "@/features/leads/types/lead.types";

const CALL_OUTCOME_FILTER_LABELS: Partial<Record<LeadStatus, string>> = {
  NEW: "New Lead (Pending Call)",
  FOLLOW_UP: "Follow-up",
  MEETING_SCHEDULED: "Meeting Scheduled",
  IN_FUTURE: "Future Lead",
  NOT_INTERESTED: "Not Interested",
  WRONG_NUMBER: "Invalid Leads",
  CONVERTED: "Converted",
};
import type {
  CallAssignmentFilter,
  CallDurationBucket,
  CallHistoryEnrichedRow,
  CallHistoryFilterState,
} from "../types/call-history.types";

export interface CallHistoryFiltersProps {
  readonly allRows: readonly CallHistoryEnrichedRow[];
  readonly filteredCount: number;
  readonly employees: readonly EmployeeRecord[];
  readonly draftFilters: CallHistoryFilterState;
  readonly validationError: string | null;
  readonly hasActiveFilters: boolean;
  readonly hasPendingChanges: boolean;
  readonly onlyNewLeads?: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onDraftChange: <K extends keyof CallHistoryFilterState>(
    key: K,
    value: CallHistoryFilterState[K],
  ) => void;
  readonly onApplyFilters: () => void;
  readonly onResetFilters: () => void;
}

const ASSIGNMENT_OPTIONS: ReadonlyArray<{
  readonly value: CallAssignmentFilter;
  readonly label: string;
}> = [
  { value: "all", label: "All Pending Calls" },
  { value: "assigned", label: "Assigned Pending" },
  { value: "unassigned", label: "Unassigned Pending" },
];

const DURATION_OPTIONS: ReadonlyArray<{
  readonly value: CallDurationBucket;
  readonly label: string;
}> = [
  { value: "all", label: "All durations" },
  { value: "short", label: "Short (<= 5 min)" },
  { value: "medium", label: "Medium (6-15 min)" },
  { value: "long", label: "Long (> 15 min)" },
];

export function CallHistoryFilters({
  allRows,
  filteredCount,
  employees,
  draftFilters,
  validationError,
  hasActiveFilters,
  hasPendingChanges,
  onlyNewLeads = false,
  onSearchChange,
  onDraftChange,
  onApplyFilters,
  onResetFilters,
}: CallHistoryFiltersProps) {
  const priorityOptions = useMemo<readonly FilterOption<LeadManagementPriority>[]>(
    () =>
      LEAD_MANAGEMENT_PRIORITIES.map((priority) => ({
        value: priority,
        label: priority,
        count: allRows.filter((row) => row.lead?.priority === priority).length,
      })),
    [allRows],
  );
  const outcomeOptions = useMemo<readonly FilterOption<LeadStatus>[]>(() => {
    const callOutcomePool: readonly LeadStatus[] = [
      "NEW",
      ...LEAD_ACTION_STATUSES,
    ];
    return callOutcomePool.map((status) => ({
      value: status,
      label: CALL_OUTCOME_FILTER_LABELS[status] ?? status,
      count: allRows.filter((row) => row.call.outcome === status).length,
    }));
  }, [allRows]);

  const employeeItems = useMemo(
    () => [
      { label: "All employees", value: "all" },
      ...employees.map((emp) => ({
        label:
          emp.status === "ACTIVE" ? emp.name : `${emp.name} (Inactive)`,
        value: emp.id,
      })),
    ],
    [employees],
  );

  const sourceItems = useMemo(
    () => [
      { label: "All lead sources", value: "all" },
      ...LEAD_MANAGEMENT_SOURCES.map((source) => ({
        label: source,
        value: source,
      })),
    ],
    [],
  );

  return (
    <ContentCard
      title="Search & Call Activity Filters"
      description="Filter call logs by customer, phone, employee, date window, call outcome, duration, lead source, or follow-up requirement."
      actions={
        <Badge variant="secondary" className="h-7 px-2.5 font-normal tabular-nums">
          Showing {filteredCount} of {allRows.length}
        </Badge>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 lg:col-span-2">
            <label className="text-xs font-medium text-muted-foreground">
              Search Customer, Phone, or Employee
            </label>
            <SearchInput
              value={draftFilters.search}
              onValueChange={onSearchChange}
              debounceMs={150}
              placeholder="Search customer, company, phone, employee, or Call ID..."
              ariaLabel="Search call history records"
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              From Date
            </label>
            <Input
              type="date"
              value={draftFilters.dateFrom}
              onChange={(event) =>
                onDraftChange("dateFrom", event.target.value)
              }
              className="h-9 bg-surface text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              To Date
            </label>
            <Input
              type="date"
              value={draftFilters.dateTo}
              onChange={(event) => onDraftChange("dateTo", event.target.value)}
              className="h-9 bg-surface text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Employee
            </label>
            <Select
              items={employeeItems}
              value={draftFilters.employeeId || "all"}
              onValueChange={(value) => {
                onDraftChange(
                  "employeeId",
                  !value || value === "all" ? "" : value,
                );
              }}
            >
              <SelectTrigger className="h-9 w-full bg-surface text-sm">
                <SelectValue placeholder="All employees" />
              </SelectTrigger>
              <SelectContent align="start">
                {employeeItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {onlyNewLeads ? (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Pending Queue Status
                </label>
                <Select
                  items={ASSIGNMENT_OPTIONS}
                  value={draftFilters.assignment}
                  onValueChange={(value) => {
                    if (value) {
                      onDraftChange(
                        "assignment",
                        value as CallAssignmentFilter,
                      );
                    }
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-surface text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    {ASSIGNMENT_OPTIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Lead Priority
                </label>
                <div>
                  <FilterDropdown
                    label="All Priorities"
                    options={priorityOptions}
                    selectedValues={draftFilters.priorities}
                    onChange={(values) => onDraftChange("priorities", values)}
                    className="w-full justify-between"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Call Outcome
                </label>
                <div>
                  <FilterDropdown
                    label="Call Outcomes"
                    options={outcomeOptions}
                    selectedValues={draftFilters.outcomes}
                    onChange={(values) => onDraftChange("outcomes", values)}
                    className="w-full justify-between"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Call Duration
                </label>
                <Select
                  items={DURATION_OPTIONS}
                  value={draftFilters.duration}
                  onValueChange={(value) => {
                    if (value) {
                      onDraftChange("duration", value as CallDurationBucket);
                    }
                  }}
                >
                  <SelectTrigger className="h-9 w-full bg-surface text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    {DURATION_OPTIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Lead Source
            </label>
            <Select
              items={sourceItems}
              value={draftFilters.leadSource}
              onValueChange={(value) => {
                if (value) {
                  onDraftChange(
                    "leadSource",
                    value as LeadManagementSource | "all",
                  );
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-surface text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start">
                {sourceItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

        </div>

        {validationError ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-3">
          {hasActiveFilters || hasPendingChanges ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onResetFilters}
                className="h-8 gap-1.5 bg-surface"
              >
                <RotateCcw className="size-3.5" />
                <span>Reset Filters</span>
              </Button>
            ) : null}

            <Button
              type="button"
              size="sm"
              onClick={onApplyFilters}
              className="h-8 gap-1.5"
            >
              <Check className="size-3.5" />
              <span>Apply Filters</span>
            </Button>
        </div>
      </div>
    </ContentCard>
  );
}

