"use client";

import { useMemo } from "react";
import { Phone, PhoneCall, RefreshCw, UserCheck } from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/formatters";
import type { CallHistoryEnrichedRow } from "../types/call-history.types";
import { CallDurationDisplay } from "./CallDurationDisplay";
import {
  CallFollowUpStatusBadge,
  CallOutcomeBadge,
} from "./CallOutcomeBadge";

const columnHelper = createCrmColumnHelper<CallHistoryEnrichedRow>();

export interface CallHistoryTableProps {
  readonly rows: readonly CallHistoryEnrichedRow[];
  readonly isLoading?: boolean;
  readonly hasActiveFilters?: boolean;
  readonly onlyNewLeads?: boolean;
  readonly onViewDetails: (row: CallHistoryEnrichedRow) => void;
  readonly onEditLead: (row: CallHistoryEnrichedRow) => void;
  readonly onLogCall: (row: CallHistoryEnrichedRow) => void;
  readonly onChangeStatus: (row: CallHistoryEnrichedRow) => void;
  readonly onAssignEmployee: (row: CallHistoryEnrichedRow) => void;
  readonly onResetFilters: () => void;
}

export function CallHistoryTable({
  rows,
  isLoading = false,
  hasActiveFilters = false,
  onlyNewLeads = false,
  onViewDetails,
  onEditLead,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
  onResetFilters,
}: CallHistoryTableProps) {

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => row.call.id, {
          id: "callId",
          header: "Call ID",
          cell: ({ row }) =>
            row.original.call.id.startsWith("QUEUE-") ? (
              <span className="inline-flex items-center rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary whitespace-nowrap">
                NEW LEAD
              </span>
            ) : (
              <span className="font-mono text-xs font-medium text-muted-foreground whitespace-nowrap">
                {row.original.call.id}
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
            <div className="min-w-[175px] max-w-[215px]">
              <p
                title={row.original.companyName}
                className="truncate font-medium text-foreground"
              >
                {row.original.companyName}
              </p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {row.original.call.leadId}
                {row.original.lead ? ` · ${row.original.lead.source}` : ""}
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
          id: "employeeName",
          header: "Employee Name",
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
                      Inactive rep
                    </p>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor((row) => row.call.calledAt, {
          id: "callDate",
          header: "Call Date",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-sm text-foreground tabular-nums">
              {row.original.callDateLabel}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.callTimeLabel, {
          id: "callTime",
          header: "Call Time",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-sm text-muted-foreground tabular-nums">
              {row.original.callTimeLabel}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.call.outcome, {
          id: "outcome",
          header: "Call Outcome",
          cell: ({ row }) => (
            <CallOutcomeBadge
              outcome={row.original.call.outcome}
              showLabel={row.original.call.outcome === "NEW"}
            />
          ),
        }),
        columnHelper.accessor((row) => row.call.durationMinutes, {
          id: "duration",
          header: "Call Duration",
          cell: ({ row }) =>
            row.original.call.id.startsWith("QUEUE-") ? (
              <span className="inline-flex items-center rounded bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground italic whitespace-nowrap">
                Pending call
              </span>
            ) : (
              <CallDurationDisplay minutes={row.original.call.durationMinutes} />
            ),
        }),
        columnHelper.accessor(
          (row) => row.followUpDateLabel ?? "No follow-up",
          {
            id: "followUpDate",
            header: "Follow-up Date",
            cell: ({ row }) => {
              const { followUpDateLabel, followUpStatus } = row.original;
              if (!followUpDateLabel) {
                return (
                  <span className="text-xs text-muted-foreground">None</span>
                );
              }
              return (
                <div className="flex flex-col items-start gap-1 whitespace-nowrap">
                  <span className="text-xs font-medium text-foreground tabular-nums">
                    {followUpDateLabel}
                  </span>
                  {followUpStatus ? (
                    <CallFollowUpStatusBadge status={followUpStatus} />
                  ) : null}
                </div>
              );
            },
          },
        ),
        columnHelper.accessor((row) => row.call.notes, {
          id: "notes",
          header: "Call Notes",
          cell: ({ row }) => (
            <p
              title={row.original.call.notes}
              className="max-w-[230px] truncate text-xs text-muted-foreground"
            >
              {row.original.call.notes}
            </p>
          ),
        }),
      ]),
    [],
  );

  return (
    <ReusableDataTable
      data={rows}
      columns={columns}
      getRowId={(row) => row.call.id}
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 20, 50]}
      isLoading={isLoading}
      onRowClick={onViewDetails}
      actionsHeaderLabel="Actions"
      renderRowActions={(row) => (
        <ActionDropdown
          label={`${row.call.id} Actions`}
          onView={() => onViewDetails(row)}
          onEdit={() => onEditLead(row)}
          actions={[
            {
              id: "log-call-menu",
              label: "Log Call",
              icon: <PhoneCall className="size-4" />,
              onClick: () => onLogCall(row),
            },
            {
              id: "change-status-menu",
              label: "Change Status",
              icon: <RefreshCw className="size-4" />,
              onClick: () => onChangeStatus(row),
            },
            {
              id: "assign-menu",
              label: "Assign Employee",
              icon: <UserCheck className="size-4" />,
              onClick: () => onAssignEmployee(row),
            },
          ]}
        />
      )}
      emptyTitle={
        onlyNewLeads && !hasActiveFilters
          ? "No uncalled new leads waiting"
          : "No call records matched your filters"
      }
      emptyDescription={
        hasActiveFilters
          ? "Adjust or reset your active search and filter controls."
          : onlyNewLeads
            ? "New leads awaiting their first call appear here. Once called or updated, they move automatically to their updated stage."
            : "New leads and logged calls across all outcomes will appear here automatically."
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
  );
}

