"use client";

import { useMemo } from "react";
import { AlertCircle, RotateCcw, X } from "lucide-react";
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
  FOLLOW_UP_COMPUTED_STATUSES,
  FOLLOW_UP_DUE_BUCKETS,
  FOLLOW_UP_PRIORITIES,
  type FollowUpComputedStatus,
  type FollowUpDueBucket,
  type FollowUpEnrichedRow,
  type FollowUpFilterState,
  type FollowUpPriority,
} from "../types/follow-up.types";

const DUE_BUCKET_LABELS: Record<FollowUpDueBucket, string> = {
  due_today: "Due Today",
  overdue: "Overdue (Past Due)",
  upcoming: "Upcoming",
  pending: "Pending",
};

const STATUS_LABELS: Record<FollowUpComputedStatus, string> = {
  PENDING: "Pending",
  COMPLETED: "Completed",
  OVERDUE: "Overdue",
  CANCELLED: "Cancelled",
};

const PRIORITY_LABELS: Record<FollowUpPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export interface FollowUpFiltersProps {
  readonly allRows: readonly FollowUpEnrichedRow[];
  readonly filteredCount: number;
  readonly employees: readonly EmployeeRecord[];
  readonly filters: FollowUpFilterState;
  readonly todayDateStr: string;
  readonly dateError: string | null;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onEmployeeChange: (employeeId: string) => void;
  readonly onDateFromChange: (dateFrom: string) => void;
  readonly onDateToChange: (dateTo: string) => void;
  readonly onPrioritiesChange: (values: readonly FollowUpPriority[]) => void;
  readonly onStatusesChange: (
    values: readonly FollowUpComputedStatus[],
  ) => void;
  readonly onDueBucketsChange: (values: readonly FollowUpDueBucket[]) => void;
  readonly onResetFilters: () => void;
}

export function FollowUpFilters({
  allRows,
  filteredCount,
  employees,
  filters,
  todayDateStr,
  dateError,
  hasActiveFilters,
  onSearchChange,
  onEmployeeChange,
  onDateFromChange,
  onDateToChange,
  onPrioritiesChange,
  onStatusesChange,
  onDueBucketsChange,
  onResetFilters,
}: FollowUpFiltersProps) {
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

  const priorityOptions = useMemo<readonly FilterOption<FollowUpPriority>[]>(
    () =>
      FOLLOW_UP_PRIORITIES.map((priority) => ({
        value: priority,
        label: PRIORITY_LABELS[priority],
        count: allRows.filter((row) => row.priority === priority).length,
      })),
    [allRows],
  );

  const statusOptions = useMemo<
    readonly FilterOption<FollowUpComputedStatus>[]
  >(
    () =>
      FOLLOW_UP_COMPUTED_STATUSES.filter(
        (status) => status === "PENDING" || status === "OVERDUE",
      ).map((status) => ({
        value: status,
        label: STATUS_LABELS[status],
        count: allRows.filter((row) => row.computedStatus === status).length,
      })),
    [allRows],
  );

  const dueBucketOptions = useMemo<readonly FilterOption<FollowUpDueBucket>[]>(
    () =>
      FOLLOW_UP_DUE_BUCKETS.map((bucket) => ({
        value: bucket,
        label: DUE_BUCKET_LABELS[bucket],
        count: allRows.filter((row) => {
          switch (bucket) {
            case "due_today":
              return row.followUp.followUpDate === todayDateStr;
            case "overdue":
              return row.computedStatus === "OVERDUE";
            case "upcoming":
              return row.followUp.followUpDate > todayDateStr;
            case "pending":
              return row.computedStatus === "PENDING";
          }
        }).length,
      })),
    [allRows, todayDateStr],
  );

  return (
    <ContentCard
      title="Filter Follow-ups"
      description="Search by customer name or phone number, and narrow by employee, date window, priority, or status."
      actions={
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="h-7 px-2.5 font-normal tabular-nums">
            Showing {filteredCount} of {allRows.length}
          </Badge>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-8 gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
              Reset
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-medium text-muted-foreground">
              Search Customer, Phone, or Subject
            </label>
            <SearchInput
              value={filters.search}
              onValueChange={onSearchChange}
              debounceMs={150}
              placeholder="Search customer name, phone, company, or FU ID..."
              ariaLabel="Search follow-ups"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              From Date
            </label>
            <Input
              type="date"
              value={filters.dateFrom}
              onChange={(event) => onDateFromChange(event.target.value)}
              className="h-9 bg-surface text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              To Date
            </label>
            <Input
              type="date"
              value={filters.dateTo}
              onChange={(event) => onDateToChange(event.target.value)}
              className="h-9 bg-surface text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Assigned Employee
            </label>
            <Select
              items={employeeItems}
              value={filters.employeeId || "all"}
              onValueChange={(value) =>
                onEmployeeChange(!value || value === "all" ? "" : value)
              }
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

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Due Timing
            </label>
            <FilterDropdown
              label="All Due Dates"
              options={dueBucketOptions}
              selectedValues={filters.dueBuckets}
              onChange={(values) => onDueBucketsChange(values)}
              className="h-9 w-full justify-between"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Priority
            </label>
            <FilterDropdown
              label="All Priorities"
              options={priorityOptions}
              selectedValues={filters.priorities}
              onChange={(values) => onPrioritiesChange(values)}
              className="h-9 w-full justify-between"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Status
            </label>
            <FilterDropdown
              label="All Statuses"
              options={statusOptions}
              selectedValues={filters.statuses}
              onChange={(values) => onStatusesChange(values)}
              className="h-9 w-full justify-between"
            />
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3 text-xs">
            <span className="font-medium text-muted-foreground">
              Active filters:
            </span>
            {filters.search.trim() ? (
              <Badge variant="outline" className="gap-1 bg-surface pr-1.5">
                <span>Search: &ldquo;{filters.search.trim()}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Clear search filter"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ) : null}
            {filters.employeeId ? (
              <Badge variant="outline" className="gap-1 bg-surface pr-1.5">
                <span>
                  Employee:{" "}
                  {employeeItems.find((e) => e.value === filters.employeeId)
                    ?.label ?? filters.employeeId}
                </span>
                <button
                  type="button"
                  onClick={() => onEmployeeChange("")}
                  className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Clear employee filter"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ) : null}
            {filters.dateFrom ? (
              <Badge variant="outline" className="gap-1 bg-surface pr-1.5">
                <span>From: {filters.dateFrom}</span>
                <button
                  type="button"
                  onClick={() => onDateFromChange("")}
                  className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Clear from date filter"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ) : null}
            {filters.dateTo ? (
              <Badge variant="outline" className="gap-1 bg-surface pr-1.5">
                <span>To: {filters.dateTo}</span>
                <button
                  type="button"
                  onClick={() => onDateToChange("")}
                  className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Clear to date filter"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ) : null}
            {filters.priorities.map((priority) => (
              <Badge
                key={priority}
                variant="outline"
                className="gap-1 bg-surface pr-1.5"
              >
                <span>Priority: {PRIORITY_LABELS[priority]}</span>
                <button
                  type="button"
                  onClick={() =>
                    onPrioritiesChange(
                      filters.priorities.filter((p) => p !== priority),
                    )
                  }
                  className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Remove ${priority} priority filter`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
            {filters.dueBuckets.map((bucket) => (
              <Badge
                key={bucket}
                variant="outline"
                className="gap-1 bg-surface pr-1.5"
              >
                <span>Due: {DUE_BUCKET_LABELS[bucket]}</span>
                <button
                  type="button"
                  onClick={() =>
                    onDueBucketsChange(
                      filters.dueBuckets.filter((b) => b !== bucket),
                    )
                  }
                  className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Remove ${bucket} due filter`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
            {filters.statuses.map((status) => (
              <Badge
                key={status}
                variant="outline"
                className="gap-1 bg-surface pr-1.5"
              >
                <span>Status: {STATUS_LABELS[status]}</span>
                <button
                  type="button"
                  onClick={() =>
                    onStatusesChange(
                      filters.statuses.filter((s) => s !== status),
                    )
                  }
                  className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Remove ${status} status filter`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        ) : null}

        {dateError ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{dateError}</span>
          </div>
        ) : null}
      </div>
    </ContentCard>
  );
}

