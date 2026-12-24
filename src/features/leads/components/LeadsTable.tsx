"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Route } from "next";
import Link from "next/link";
import type { RowSelectionState } from "@tanstack/react-table";
import {
  FileText,
  PhoneCall,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
import { StatusBadge } from "@/components/common/status-badge";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatInrAmount } from "@/features/clients/utils/client-finance.utils";
import { formatDate } from "@/lib/formatters";
import type {
  LeadEmployee,
  LeadFollowUpRecord,
  LeadMeetingRecord,
  LeadRecord,
} from "../types/lead.types";
import {
  formatLeadLocation,
  getEmployeeById,
  getLocalDateInputValue,
  getRelevantScheduleForLead,
  LEAD_MEETING_MODE_SHORT_LABELS,
} from "../utils/lead-helpers";
import { LeadStatusBadge } from "./LeadStatusBadge";

const emptySubscribe = () => () => {};
const columnHelper = createCrmColumnHelper<LeadRecord>();

export interface LinkedClientSummary {
  readonly id: string;
  readonly businessName: string;
  readonly quotationNumber?: string;
  readonly quotationTotalInr?: number;
}

export interface LeadsTableProps {
  readonly leads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly rowSelection: RowSelectionState;
  readonly onRowSelectionChange: (next: RowSelectionState) => void;
  readonly isLoading?: boolean;
  readonly onViewDetails: (lead: LeadRecord) => void;
  readonly onEditLead?: (lead: LeadRecord) => void;
  readonly onAssignLead?: (lead: LeadRecord) => void;
  readonly onLogCall?: (lead: LeadRecord) => void;
  readonly onChangeStatus?: (lead: LeadRecord) => void;
  readonly statusActionLabel?: string;
  readonly clientByLeadId?: ReadonlyMap<string, LinkedClientSummary>;
  readonly onAddQuotationToClient?: (lead: LeadRecord) => void;
  readonly onDeleteLead?: (lead: LeadRecord) => void;
  readonly onResetFilters: () => void;
}

export function LeadsTable({
  leads,
  employees,
  followUps,
  meetings,
  rowSelection,
  onRowSelectionChange,
  isLoading = false,
  onViewDetails,
  onEditLead,
  onAssignLead,
  onLogCall,
  onChangeStatus,
  statusActionLabel = "Change Status",
  clientByLeadId,
  onAddQuotationToClient,
  onDeleteLead,
  onResetFilters,
}: LeadsTableProps) {
  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () => getLocalDateInputValue(),
    () => "2026-12-20",
  );

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("id", {
          header: "Lead ID",
          cell: ({ getValue }) => (
            <span className="font-mono text-xs font-medium text-muted-foreground">
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("businessName", {
          header: "Business Name",
          cell: ({ row }) => (
            <div className="min-w-[180px] max-w-[220px]">
              <p
                title={row.original.businessName}
                className="truncate font-medium text-foreground"
              >
                {row.original.businessName}
              </p>
              <p
                title={row.original.requiredService}
                className="truncate text-xs text-muted-foreground"
              >
                {row.original.requiredService}
              </p>
            </div>
          ),
        }),
        ...(onAddQuotationToClient
          ? [
              columnHelper.display({
                id: "quotationClient",
                header: "Quotation & Client",
                cell: ({ row }) => {
                  const linkedClient = clientByLeadId?.get(row.original.id);
                  if (linkedClient) {
                    return (
                      <div className="flex flex-col items-start gap-1">
                        <Link
                          href={`/admin/clients/${linkedClient.id}` as Route}
                          onClick={(event) => event.stopPropagation()}
                          className="inline-flex"
                        >
                          <StatusBadge tone="success" size="sm" dot>
                            Client · {linkedClient.id}
                          </StatusBadge>
                        </Link>
                        {linkedClient.quotationNumber ? (
                          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {linkedClient.quotationNumber}
                            {linkedClient.quotationTotalInr
                              ? ` · ${formatInrAmount(linkedClient.quotationTotalInr)}`
                              : ""}
                          </span>
                        ) : null}
                      </div>
                    );
                  }
                  return (
                    <Button
                      type="button"
                      size="xs"
                      onClick={(event) => {
                        event.stopPropagation();
                        onAddQuotationToClient(row.original);
                      }}
                      className="h-7 gap-1.5 shadow-xs"
                    >
                      <FileText className="size-3" aria-hidden="true" />
                      <span>Add Quotation</span>
                    </Button>
                  );
                },
              }),
            ]
          : []),
        columnHelper.accessor("contactPerson", {
          header: "Contact Person",
          cell: ({ getValue }) => (
            <span
              title={getValue()}
              className="block max-w-[160px] truncate text-foreground"
            >
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("phone", {
          header: "Phone Number",
          cell: ({ getValue }) => (
            <span className="whitespace-nowrap text-foreground tabular-nums">
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("businessCategory", {
          header: "Business Category",
          cell: ({ getValue }) => (
            <span
              title={getValue()}
              className="block max-w-[165px] truncate text-muted-foreground"
            >
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor((row) => formatLeadLocation(row), {
          id: "location",
          header: "Location",
          cell: ({ getValue }) => (
            <span
              title={getValue()}
              className="block max-w-[180px] truncate text-muted-foreground"
            >
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("source", {
          header: "Lead Source",
          cell: ({ getValue }) => (
            <StatusBadge tone="neutral" size="sm">
              {getValue()}
            </StatusBadge>
          ),
        }),
        columnHelper.accessor(
          (row) =>
            getEmployeeById(employees, row.assignedEmployeeId)?.name ??
            "Unassigned",
          {
            id: "assignedEmployee",
            header: "Assigned Employee",
            cell: ({ row }) => {
              const employee = getEmployeeById(
                employees,
                row.original.assignedEmployeeId,
              );
              if (!employee) {
                return (
                  <span className="text-xs text-muted-foreground italic">
                    Unassigned
                  </span>
                );
              }
              return (
                <div className="flex items-center gap-2">
                  <Avatar className="size-6 border border-border">
                    <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                      {employee.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="whitespace-nowrap text-foreground">
                    {employee.name}
                  </span>
                </div>
              );
            },
          },
        ),
        columnHelper.accessor("status", {
          header: "Lead Status",
          cell: ({ row }) => (
            <div className="flex flex-col items-start gap-1">
              <LeadStatusBadge status={row.original.status} />
              {row.original.latestCallId ? (
                <span className="font-mono text-[10px] text-muted-foreground">
                  {row.original.latestCallId}
                </span>
              ) : null}
            </div>
          ),
        }),
        ...(onAddQuotationToClient
          ? []
          : [
              columnHelper.accessor(
                (row) =>
                  getRelevantScheduleForLead(row, followUps, meetings)
                    ?.dateTime ?? "",
                {
                  id: "scheduledAt",
                  header: "Scheduled Follow-up / Meeting",
                  cell: ({ row }) => {
                    const schedule = getRelevantScheduleForLead(
                      row.original,
                      followUps,
                      meetings,
                    );
                    if (schedule) {
                      return (
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge
                            tone={
                              schedule.kind === "MEETING"
                                ? "default"
                                : "warning"
                            }
                            size="sm"
                          >
                            {schedule.kind === "MEETING"
                              ? schedule.meetingMode
                                ? `Meeting · ${LEAD_MEETING_MODE_SHORT_LABELS[schedule.meetingMode]}`
                                : "Meeting"
                              : "Follow-up"}
                          </StatusBadge>
                          <span className="whitespace-nowrap text-xs font-medium text-foreground tabular-nums">
                            {formatDate(schedule.dateTime, "MMM d, h:mm a")}
                          </span>
                        </div>
                      );
                    }
                    if (row.original.status === "IN_FUTURE") {
                      const futureDate = row.original.futureContactDate;
                      if (!futureDate) {
                        return (
                          <span className="text-xs text-muted-foreground">
                            {row.original.futurePeriodLabel ||
                              "Optional — No date"}
                          </span>
                        );
                      }
                      const isDueNow = futureDate <= todayStr;
                      return (
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge
                            tone={isDueNow ? "success" : "info"}
                            size="sm"
                            dot={isDueNow}
                          >
                            {isDueNow
                              ? "Available to Talk Now"
                              : "Future Scheduled"}
                          </StatusBadge>
                          <span className="whitespace-nowrap text-xs font-medium text-foreground tabular-nums">
                            {formatDate(futureDate, "MMM d, yyyy")}
                            {row.original.futurePeriodLabel
                              ? ` · ${row.original.futurePeriodLabel}`
                              : ""}
                          </span>
                        </div>
                      );
                    }
                    return (
                      <span className="text-xs text-muted-foreground">—</span>
                    );
                  },
                },
              ),
            ]),
        columnHelper.accessor("createdAt", {
          header: "Created / Activity",
          cell: ({ row }) => (
            <div className="flex flex-col gap-0.5 whitespace-nowrap text-xs tabular-nums">
              <span className="text-foreground">
                {formatDate(row.original.createdAt, "MMM d, yyyy")}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Act: {formatDate(row.original.lastActivityAt, "MMM d, h:mm a")}
              </span>
            </div>
          ),
        }),
      ]),
    [
      clientByLeadId,
      employees,
      followUps,
      meetings,
      onAddQuotationToClient,
      todayStr,
    ],
  );

  return (
    <ReusableDataTable
      data={leads}
      columns={columns}
      getRowId={(row) => row.id}
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 25, 50]}
      enableRowSelection
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      isLoading={isLoading}
      onRowClick={onViewDetails}
      renderRowActions={(lead) => (
        <ActionDropdown
          label={`${lead.id} Actions`}
          onView={() => onViewDetails(lead)}
          onEdit={onEditLead ? () => onEditLead(lead) : undefined}
          onDelete={onDeleteLead ? () => onDeleteLead(lead) : undefined}
          deleteLabel="Delete Lead"
          actions={[
            ...(onLogCall
              ? [
                  {
                    id: "log-call",
                    label: "Log Call",
                    icon: <PhoneCall className="size-4" />,
                    onClick: () => onLogCall(lead),
                  },
                ]
              : []),
            ...(onChangeStatus
              ? [
                  {
                    id: "change-status",
                    label: statusActionLabel,
                    icon: <RefreshCw className="size-4" />,
                    onClick: () => onChangeStatus(lead),
                  },
                ]
              : []),
            ...(onAssignLead
              ? [
                  {
                    id: "assign",
                    label: "Assign Employee",
                    icon: <UserCheck className="size-4" />,
                    onClick: () => onAssignLead(lead),
                  },
                ]
              : []),
          ]}
        />
      )}
      emptyTitle="No leads matched your filters"
      emptyDescription="Try clearing active filters or add a new business lead."
      emptyAction={
        <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
          Reset Filters
        </Button>
      }
    />
  );
}
