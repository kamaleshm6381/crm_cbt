"use client";

import { useMemo } from "react";
import { RotateCcw } from "lucide-react";
import {
  FilterDropdown,
  type FilterOption,
} from "@/components/common/filter-dropdown";
import { SearchInput } from "@/components/common/search-input";
import { Toolbar } from "@/components/layout/toolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  EMPLOYEE_DESIGNATIONS,
  EMPLOYEE_STATUSES,
  type EmployeeAccountStatus,
  type EmployeeDesignation,
  type EmployeeEnrichedRow,
  type EmployeeFilterState,
} from "../types/employee.types";

export interface EmployeeFiltersProps {
  readonly rows: readonly EmployeeEnrichedRow[];
  readonly filteredCount: number;
  readonly filters: EmployeeFilterState;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onStatusesChange: (values: readonly EmployeeAccountStatus[]) => void;
  readonly onDesignationsChange: (
    values: readonly EmployeeDesignation[],
  ) => void;
  readonly onResetFilters: () => void;
}

const STATUS_LABELS: Record<EmployeeAccountStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
};

export function EmployeeFilters({
  rows,
  filteredCount,
  filters,
  hasActiveFilters,
  onSearchChange,
  onStatusesChange,
  onDesignationsChange,
  onResetFilters,
}: EmployeeFiltersProps) {
  const statusOptions = useMemo<readonly FilterOption<EmployeeAccountStatus>[]>(
    () =>
      EMPLOYEE_STATUSES.map((status) => ({
        value: status,
        label: STATUS_LABELS[status],
        count: rows.filter((item) => item.employee.status === status).length,
      })),
    [rows],
  );

  const designationOptions = useMemo<
    readonly FilterOption<EmployeeDesignation>[]
  >(
    () =>
      EMPLOYEE_DESIGNATIONS.map((designation) => ({
        value: designation,
        label: designation,
        count: rows.filter(
          (item) => item.employee.designation === designation,
        ).length,
      })),
    [rows],
  );

  return (
    <Toolbar
      actions={
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="h-7 px-2.5 font-normal tabular-nums">
            Showing {filteredCount} of {rows.length}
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
      <SearchInput
        value={filters.search}
        onValueChange={onSearchChange}
        debounceMs={150}
        placeholder="Search by employee name, ID, or email..."
        ariaLabel="Search employees by name, employee ID, or email"
        className="w-full sm:max-w-xs"
      />

      <FilterDropdown
        label="Status"
        options={statusOptions}
        selectedValues={filters.statuses}
        onChange={(values) => onStatusesChange(values)}
      />

      <FilterDropdown
        label="Designation"
        options={designationOptions}
        selectedValues={filters.designations}
        onChange={(values) => onDesignationsChange(values)}
      />
    </Toolbar>
  );
}

