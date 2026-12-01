"use client";

import { useMemo } from "react";
import type { RowSelectionState } from "@tanstack/react-table";
import {
  CalendarCheck2,
  CalendarPlus,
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
  getRelevantScheduleForLead,
} from "../utils/lead-helpers";
import { LeadStatusBadge } from "./LeadStatusBadge";

const columnHelper = createCrmColumnHelper<LeadRecord>();

export interface LeadsTableProps {
  readonly leads: readonly LeadRecord[];
  readonly employees: readonly LeadEmployee[];
  readonly followUps: readonly LeadFollowUpRecord[];
  readonly meetings: readonly LeadMeetingRecord[];
  readonly rowSelection: RowSelectionState;
  readonly onRowSelectionChange: (next: RowSelectionState) => void;
  readonly isLoading?: boolean;
  readonly onViewDetails: (lead: LeadRecord) => void;
  readonly onEditLead: (lead: LeadRecord) => void;
  readonly onAssignLead: (lead: LeadRecord) => void;
  readonly onLogCall: (lead: LeadRecord) => void;
  readonly onChangeStatus: (lead: LeadRecord) => void;
  readonly onScheduleFollowUp: (lead: LeadRecord) => void;
  readonly onScheduleMeeting: (lead: LeadRecord) => void;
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
  onScheduleFollowUp,
  onScheduleMeeting,
  onResetFilters,
}: LeadsTableProps) {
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
            <div className="min-w-40">
              <p className="font-medium text-foreground">
                {row.original.businessName}
              </p>
              <p className="text-xs text-muted-foreground">
                {row.original.requiredService}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor("contactPerson", {
          header: "Contact Person",
          cell: ({ getValue }) => (
            <span className="text-foreground">{getValue()}</span>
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
            <span className="text-muted-foreground">{getValue()}</span>
          ),
        }),
        columnHelper.accessor((row) => formatLeadLocation(row), {
          id: "location",
          header: "Location",
          cell: ({ getValue }) => (
            <span className="text-muted-foreground">{getValue()}</span>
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
        columnHelper.accessor(
          (row) =>
            getRelevantScheduleForLead(row, followUps, meetings)?.dateTime ??
            "",
          {
            id: "scheduledAt",
            header: "Scheduled Follow-up / Meeting",
            cell: ({ row }) => {
              const schedule = getRelevantScheduleForLead(
                row.original,
                followUps,
                meetings,
              );
              if (!schedule) {
                return <span className="text-xs text-muted-foreground">—</span>;
              }
              return (
                <div className="flex flex-col items-start gap-1">
                  <StatusBadge
                    tone={schedule.kind === "MEETING" ? "default" : "warning"}
                    size="sm"
                  >
                    {schedule.kind === "MEETING" ? "Meeting" : "Follow-up"}
                  </StatusBadge>
                  <span className="whitespace-nowrap text-xs font-medium text-foreground tabular-nums">
                    {formatDate(schedule.dateTime, "MMM d, h:mm a")}
                  </span>
                </div>
              );
            },
          },
        ),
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
    [employees, followUps, meetings],
  );

  return (
    <ReusableDataTable
      data={leads}
      columns={columns}
      getRowId={(row) => row.id}
      enableSorting
      enablePagination
      initialPageSize={10}
      pageSizeOptions={[10, 20, 50]}
      enableRowSelection
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      isLoading={isLoading}
      onRowClick={onViewDetails}
      renderRowActions={(lead) => (
        <ActionDropdown
          label={`${lead.id} Actions`}
          onView={() => onViewDetails(lead)}
          onEdit={() => onEditLead(lead)}
          actions={[
            {
              id: "log-call",
              label: "Log Call",
              icon: <PhoneCall className="size-4" />,
              onClick: () => onLogCall(lead),
            },
            {
              id: "change-status",
              label: "Change Status",
              icon: <RefreshCw className="size-4" />,
              onClick: () => onChangeStatus(lead),
            },
            {
              id: "assign",
              label: "Assign Employee",
              icon: <UserCheck className="size-4" />,
              onClick: () => onAssignLead(lead),
            },
            {
              id: "follow-up",
              label: "Schedule Follow-up",
              icon: <CalendarPlus className="size-4" />,
              separatorBefore: true,
              onClick: () => onScheduleFollowUp(lead),
            },
            {
              id: "meeting",
              label: "Schedule Meeting",
              icon: <CalendarCheck2 className="size-4" />,
              onClick: () => onScheduleMeeting(lead),
            },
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
