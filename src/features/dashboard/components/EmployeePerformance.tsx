"use client";

import { StatusBadge } from "@/components/common/status-badge";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import { ContentCard } from "@/components/layout/content-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { StatusTone } from "@/types";
import type { EmployeePerformanceRow } from "../types/dashboard.types";

const columnHelper = createCrmColumnHelper<EmployeePerformanceRow>();

function getRateTone(rate: number): StatusTone {
  if (rate >= 25) {
    return "success";
  }
  if (rate >= 18) {
    return "info";
  }
  return "warning";
}

const performanceColumns = columnHelper.columns([
  columnHelper.accessor("name", {
    header: "Employee",
    cell: ({ row }) => (
      <div className="flex items-center gap-2.5">
        <Avatar className="size-7 border border-border">
          <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
            {row.original.initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {row.original.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {row.original.role}
          </p>
        </div>
      </div>
    ),
  }),
  columnHelper.accessor("assignedLeads", {
    header: "Assigned Leads",
    cell: ({ getValue }) => (
      <span className="font-medium text-foreground tabular-nums">
        {getValue().toLocaleString("en-US")}
      </span>
    ),
  }),
  columnHelper.accessor("callsCompleted", {
    header: "Calls Completed",
    cell: ({ getValue }) => (
      <span className="text-muted-foreground tabular-nums">
        {getValue().toLocaleString("en-US")}
      </span>
    ),
  }),
  columnHelper.accessor("followUpsCompleted", {
    header: "Follow-ups",
    cell: ({ getValue }) => (
      <span className="text-muted-foreground tabular-nums">
        {getValue().toLocaleString("en-US")}
      </span>
    ),
  }),
  columnHelper.accessor("convertedLeads", {
    header: "Converted",
    cell: ({ getValue }) => (
      <span className="font-semibold text-foreground tabular-nums">
        {getValue().toLocaleString("en-US")}
      </span>
    ),
  }),
  columnHelper.accessor("conversionRate", {
    header: "Conversion Rate",
    cell: ({ getValue }) => {
      const rate = getValue();
      return (
        <StatusBadge tone={getRateTone(rate)} size="sm">
          {rate}%
        </StatusBadge>
      );
    },
  }),
]);

export interface EmployeePerformanceProps {
  readonly data: readonly EmployeePerformanceRow[];
  readonly isLoading?: boolean;
}

export function EmployeePerformance({
  data,
  isLoading = false,
}: EmployeePerformanceProps) {
  return (
    <ContentCard
      title="Employee Performance"
      description="Lead assignment, activity output, and conversion efficiency."
    >
      <ReusableDataTable
        data={data}
        columns={performanceColumns}
        getRowId={(row) => row.id}
        searchable
        searchPlaceholder="Filter employees..."
        enableSorting
        enablePagination
        initialPageSize={5}
        pageSizeOptions={[5, 10]}
        isLoading={isLoading}
        emptyTitle="No employee metrics"
        emptyDescription="No performance records matched your filter."
      />
    </ContentCard>
  );
}

