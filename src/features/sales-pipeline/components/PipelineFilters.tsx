"use client";

import { useMemo } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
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
  LEAD_MANAGEMENT_PRIORITIES,
  LEAD_MANAGEMENT_SOURCES,
  type LeadManagementPriority,
  type LeadManagementSource,
} from "@/features/leads/types/lead.types";
import {
  SALES_PIPELINE_STAGES,
  type PipelineEnrichedOpportunity,
  type PipelineFilterState,
  type SalesPipelineStage,
} from "../types/pipeline.types";
import { PIPELINE_STAGE_CONFIG } from "../utils/pipeline.utils";

export interface PipelineFiltersProps {
  readonly allOpportunities: readonly PipelineEnrichedOpportunity[];
  readonly filteredCount: number;
  readonly employees: readonly EmployeeRecord[];
  readonly filters: PipelineFilterState;
  readonly dateError: string | null;
  readonly hasActiveFilters: boolean;
  readonly onSearchChange: (value: string) => void;
  readonly onEmployeeChange: (employeeId: string) => void;
  readonly onSourcesChange: (values: readonly LeadManagementSource[]) => void;
  readonly onPrioritiesChange: (
    values: readonly LeadManagementPriority[],
  ) => void;
  readonly onStagesChange: (values: readonly SalesPipelineStage[]) => void;
  readonly onDateFromChange: (value: string) => void;
  readonly onDateToChange: (value: string) => void;
  readonly onResetFilters: () => void;
}

export function PipelineFilters({
  allOpportunities,
  filteredCount,
  employees,
  filters,
  dateError,
  hasActiveFilters,
  onSearchChange,
  onEmployeeChange,
  onSourcesChange,
  onPrioritiesChange,
  onStagesChange,
  onDateFromChange,
  onDateToChange,
  onResetFilters,
}: PipelineFiltersProps) {
  const employeeItems = useMemo(
    () => [
      { value: "all", label: "All Employees" },
      ...employees.map((employee) => ({
        value: employee.id,
        label: employee.name,
      })),
    ],
    [employees],
  );

  const sourceOptions = useMemo<
    readonly FilterOption<LeadManagementSource>[]
  >(
    () =>
      LEAD_MANAGEMENT_SOURCES.map((source) => ({
        value: source,
        label: source,
        count: allOpportunities.filter((item) => item.leadSource === source)
          .length,
      })),
    [allOpportunities],
  );

  const priorityOptions = useMemo<
    readonly FilterOption<LeadManagementPriority>[]
  >(
    () =>
      LEAD_MANAGEMENT_PRIORITIES.map((priority) => ({
        value: priority,
        label: priority,
        count: allOpportunities.filter((item) => item.priority === priority)
          .length,
      })),
    [allOpportunities],
  );

  const stageOptions = useMemo<readonly FilterOption<SalesPipelineStage>[]>(
    () =>
      SALES_PIPELINE_STAGES.map((stage) => ({
        value: stage,
        label: PIPELINE_STAGE_CONFIG[stage].label,
        count: allOpportunities.filter((item) => item.salesStage === stage)
          .length,
      })),
    [allOpportunities],
  );

  return (
    <ContentCard
      title="Pipeline Search & Filters"
      description="Filter Kanban cards and table rows simultaneously by search, owner, source, priority, stage, or activity date."
      actions={
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="h-7 px-2.5 font-normal tabular-nums">
            Showing {filteredCount} of {allOpportunities.length}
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
      <div className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="space-y-1.5 lg:col-span-2">
            <label className="text-xs font-medium text-muted-foreground">
              Search Customer, Company, Phone, or Lead ID
            </label>
            <SearchInput
              value={filters.search}
              onValueChange={onSearchChange}
              debounceMs={150}
              placeholder="Search customer, company, phone, LD-1001..."
            />
          </div>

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
                <SelectValue placeholder="All Employees" />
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

          <div className="flex flex-col justify-end gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <FilterDropdown
                label="Source"
                options={sourceOptions}
                selectedValues={filters.sources}
                onChange={onSourcesChange}
                className="flex-1"
              />
              <FilterDropdown
                label="Priority"
                options={priorityOptions}
                selectedValues={filters.priorities}
                onChange={onPrioritiesChange}
                className="flex-1"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              label="Sales Stage"
              options={stageOptions}
              selectedValues={filters.stages}
              onChange={onStagesChange}
            />
          </div>

          {dateError ? (
            <p
              role="alert"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-danger"
            >
              <AlertCircle className="size-3.5" aria-hidden="true" />
              {dateError}
            </p>
          ) : null}
        </div>
      </div>
    </ContentCard>
  );
}