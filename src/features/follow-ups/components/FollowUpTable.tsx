"use client";

import { useMemo } from "react";
import {
  Phone,
  PhoneCall,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatDate, getInitials } from "@/lib/formatters";
import type { FollowUpEnrichedRow } from "../types/follow-up.types";
import { FollowUpPriorityBadge } from "./FollowUpPriorityBadge";
import { FollowUpStatusBadge } from "./FollowUpStatusBadge";

const columnHelper = createCrmColumnHelper<FollowUpEnrichedRow>();

export interface FollowUpTableProps {
  readonly rows: readonly FollowUpEnrichedRow[];
  readonly isLoading?: boolean;
  readonly hasActiveFilters?: boolean;
  readonly onViewDetails: (row: FollowUpEnrichedRow) => void;
  readonly onEditFollowUp: (row: FollowUpEnrichedRow) => void;
  readonly onLogCall: (row: FollowUpEnrichedRow) => void;
  readonly onChangeStatus: (row: FollowUpEnrichedRow) => void;
  readonly onAssignEmployee: (row: FollowUpEnrichedRow) => void;
  readonly onResetFilters: () => void;
}

export function FollowUpTable({
  rows,
  isLoading = false,
  hasActiveFilters = false,
  onViewDetails,
  onEditFollowUp,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
  onResetFilters,
}: FollowUpTableProps) {

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => row.followUp.id, {
          id: "followUpId",
          header: "Follow-up ID",
          cell: ({ row }) => (
            <span className="font-mono text-xs font-medium text-muted-foreground whitespace-nowrap">
              {row.original.followUp.id}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.customerName, {
          id: "customerName",
          header: "Customer Name",
          cell: ({ row }) => (
            <span className="font-medium text-foreground whitespace-nowrap">
              {row.original.customerName}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.companyName, {
          id: "companyName",
          header: "Company Name",
          cell: ({ row }) => (
            <div className="min-w-[180px] max-w-[220px]">
              <p
                title={row.original.companyName}
                className="truncate font-medium text-foreground"
              >
                {row.original.companyName}
              </p>
              <p
                title={row.original.followUp.title}
                className="truncate text-xs text-muted-foreground"
              >
                {row.original.followUp.title}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.phoneNumber, {
          id: "phoneNumber",
          header: "Phone Number",
          cell: ({ row }) => (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-foreground tabular-nums">
              <Phone className="size-3.5 shrink-0 text-muted-foreground/70" />
              {row.original.phoneNumber}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.employeeName, {
          id: "assignedEmployee",
          header: "Assigned Employee",
          cell: ({ row }) => {
            const { employee, employeeName, employeeActive } = row.original;
            return (
              <div className="flex min-w-[150px] max-w-[190px] items-center gap-2">
                <Avatar className="size-7 shrink-0 border border-border">
                  <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                    {employee?.initials || getInitials(employeeName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {employeeName}
                  </p>
                  {!employeeActive ? (
                    <p className="text-[11px] text-muted-foreground">
                      Inactive
                    </p>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor(
          (row) => row.previousCallDateLabel ?? "No prior call",
          {
            id: "previousCallDate",
            header: "Previous Call Date",
            cell: ({ row }) => (
              <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                {row.original.previousCallDateLabel ?? "No prior call"}
              </span>
            ),
          },
        ),
        columnHelper.accessor((row) => row.followUp.followUpDate, {
          id: "followUpDate",
          header: "Follow-up Date",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-sm font-medium text-foreground tabular-nums">
              {formatDate(row.original.followUp.followUpDate, "MMM d, yyyy")}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.followUp.followUpTime, {
          id: "followUpTime",
          header: "Follow-up Time",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-sm text-muted-foreground tabular-nums">
              {row.original.followUp.followUpTime}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.priority, {
          id: "priority",
          header: "Priority",
          cell: ({ row }) => (
            <FollowUpPriorityBadge priority={row.original.priority} />
          ),
        }),
        columnHelper.accessor((row) => row.computedStatus, {
          id: "status",
          header: "Follow-up Status",
          cell: ({ row }) => (
            <FollowUpStatusBadge status={row.original.computedStatus} />
          ),
        }),
      ]),
    [],
  );

  return (
    <>
      <ReusableDataTable
        data={rows}
        columns={columns}
        getRowId={(row) => row.followUp.id}
        enableSorting
        enablePagination
        initialPageSize={10}
        pageSizeOptions={[10, 20, 50]}
        isLoading={isLoading}
        onRowClick={onViewDetails}
        actionsHeaderLabel="Actions"
        renderRowActions={(row) => (
          <div className="flex items-center justify-end">
            <ActionDropdown
              label={`${row.followUp.id} Actions`}
              onView={() => onViewDetails(row)}
              onEdit={() => onEditFollowUp(row)}
              actions={[
                {
                  id: "log-call",
                  label: "Log Call",
                  icon: <PhoneCall className="size-4" />,
                  onClick: () => onLogCall(row),
                },
                {
                  id: "change-status",
                  label: "Change Status",
                  icon: <RefreshCw className="size-4" />,
                  onClick: () => onChangeStatus(row),
                },
                {
                  id: "assign",
                  label: "Assign Employee",
                  icon: <UserCheck className="size-4" />,
                  onClick: () => onAssignEmployee(row),
                },
              ]}
            />
          </div>
        )}
        emptyTitle="No active follow-ups matched your criteria"
        emptyDescription={
          hasActiveFilters
            ? "Clear or adjust active filters to see scheduled follow-ups."
            : "Active follow-ups and rescheduled follow-ups appear here. Completed follow-ups or leads moved to another stage are excluded."
        }
        emptyAction={
          hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetFilters}
            >
              Reset Filters
            </Button>
          ) : undefined
        }
      />
    </>
  );
}

