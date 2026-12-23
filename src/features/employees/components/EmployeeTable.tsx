"use client";

import { useMemo, useState } from "react";
import { Mail, Phone, Power, UserCheck } from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/formatters";
import type {
  EmployeeEnrichedRow,
  EmployeeRecord,
} from "../types/employee.types";
import { EmployeeStatusBadge } from "./EmployeeStatusBadge";

const columnHelper = createCrmColumnHelper<EmployeeEnrichedRow>();

export interface EmployeeTableProps {
  readonly rows: readonly EmployeeEnrichedRow[];
  readonly isLoading?: boolean;
  readonly hasActiveFilters?: boolean;
  readonly onViewDetails: (row: EmployeeEnrichedRow) => void;
  readonly onEditEmployee: (employee: EmployeeRecord) => void;
  readonly onToggleStatus: (employeeId: string) => void;
  readonly onDeleteEmployee: (employeeId: string) => void;
  readonly onResetFilters: () => void;
}

export function EmployeeTable({
  rows,
  isLoading = false,
  hasActiveFilters = false,
  onViewDetails,
  onEditEmployee,
  onToggleStatus,
  onDeleteEmployee,
  onResetFilters,
}: EmployeeTableProps) {
  const [deleteTarget, setDeleteTarget] = useState<EmployeeEnrichedRow | null>(
    null,
  );

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => row.employee.employeeCode, {
          id: "employeeCode",
          header: "Employee ID",
          cell: ({ row }) => (
            <span className="font-mono text-xs font-medium text-muted-foreground">
              {row.original.employee.employeeCode}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.employee.name, {
          id: "name",
          header: "Employee Name",
          cell: ({ row }) => {
            const { employee } = row.original;
            return (
              <div className="flex min-w-[180px] max-w-[220px] items-center gap-2.5">
                <Avatar className="size-8 shrink-0 border border-border">
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {employee.initials || getInitials(employee.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {employee.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {employee.department}
                  </p>
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor((row) => row.employee.email, {
          id: "email",
          header: "Email",
          cell: ({ getValue }) => (
            <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <Mail className="size-3.5 shrink-0 text-muted-foreground/70" />
              <span className="max-w-48 truncate">{getValue()}</span>
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.employee.phone, {
          id: "phone",
          header: "Phone Number",
          cell: ({ getValue }) => (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-foreground tabular-nums">
              <Phone className="size-3.5 shrink-0 text-muted-foreground/70" />
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.employee.designation, {
          id: "designation",
          header: "Designation",
          cell: ({ getValue }) => (
            <span className="whitespace-nowrap text-sm text-foreground">
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.metrics.assignedLeads, {
          id: "assignedLeads",
          header: "Assigned Leads",
          cell: ({ row }) => (
            <div className="whitespace-nowrap tabular-nums">
              <span className="font-medium text-foreground">
                {row.original.metrics.assignedLeads}
              </span>
              <span className="ml-1.5 text-xs text-muted-foreground">
                / {row.original.employee.monthlyLeadTarget}
              </span>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.metrics.callsCompleted, {
          id: "callsCompleted",
          header: "Calls Completed",
          cell: ({ row }) => (
            <div className="whitespace-nowrap tabular-nums">
              <span className="font-medium text-foreground">
                {row.original.metrics.callsCompleted}
              </span>
              <span className="ml-1.5 text-xs text-muted-foreground">
                / {row.original.employee.monthlyCallTarget}
              </span>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.metrics.conversionRate, {
          id: "conversionRate",
          header: "Conversion Rate",
          cell: ({ row }) => {
            const rate = row.original.metrics.conversionRate;
            return (
              <span
                className={
                  rate >= 25
                    ? "font-semibold text-success tabular-nums"
                    : "font-medium text-foreground tabular-nums"
                }
              >
                {rate}%
              </span>
            );
          },
        }),
        columnHelper.accessor((row) => row.employee.status, {
          id: "status",
          header: "Status",
          cell: ({ row }) => (
            <EmployeeStatusBadge status={row.original.employee.status} size="sm" />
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
        getRowId={(row) => row.employee.id}
        enableSorting
        enablePagination
        initialPageSize={10}
        pageSizeOptions={[10, 20, 50]}
        isLoading={isLoading}
        onRowClick={onViewDetails}
        actionsHeaderLabel="Actions"
        renderRowActions={(row) => {
          const isActive = row.employee.status === "ACTIVE";
          return (
            <ActionDropdown
              label={`${row.employee.employeeCode} Actions`}
              viewLabel="View Details"
              editLabel="Edit Employee"
              deleteLabel="Delete Employee"
              onView={() => onViewDetails(row)}
              onEdit={() => onEditEmployee(row.employee)}
              onDelete={() => setDeleteTarget(row)}
              actions={[
                {
                  id: "toggle-status",
                  label: isActive ? "Deactivate Employee" : "Activate Employee",
                  icon: isActive ? (
                    <Power className="size-4 text-amber-600" />
                  ) : (
                    <UserCheck className="size-4 text-success" />
                  ),
                  separatorBefore: true,
                  onClick: () => onToggleStatus(row.employee.id),
                },
              ]}
            />
          );
        }}
        emptyTitle="No employees matched your criteria"
        emptyDescription={
          hasActiveFilters
            ? "Clear or adjust the active search and status/designation filters."
            : "Add your first sales representative to start assigning leads and tracking calls."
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
        variant="danger"
        title={
          deleteTarget
            ? `Delete ${deleteTarget.employee.name}?`
            : "Delete employee?"
        }
        description={
          deleteTarget
            ? deleteTarget.metrics.assignedLeads > 0
              ? `This permanently removes ${deleteTarget.employee.name} (${deleteTarget.employee.employeeCode}). Their ${deleteTarget.metrics.assignedLeads} assigned lead${deleteTarget.metrics.assignedLeads === 1 ? "" : "s"} will be preserved and moved to Unassigned. Consider deactivating the employee instead if you only want to pause access.`
              : `This permanently removes ${deleteTarget.employee.name} (${deleteTarget.employee.employeeCode}) from the team directory.`
            : ""
        }
        confirmLabel="Delete Employee"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteEmployee(deleteTarget.employee.id);
            setDeleteTarget(null);
          }
        }}
      />
    </>
  );
}

