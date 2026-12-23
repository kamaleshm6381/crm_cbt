"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { Route } from "next";
import Link from "next/link";
import type { RowSelectionState } from "@tanstack/react-table";
import {
  ArrowLeft,
  Clock,
  History,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  FilterDropdown,
  type FilterOption,
} from "@/components/common/filter-dropdown";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import { Toolbar } from "@/components/layout/toolbar";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters";
import {
  DELETED_LEAD_RETENTION_DAYS,
  useLeadsManagement,
} from "../hooks/use-leads-management";
import type { DeletedLeadRecord, LeadStatus } from "../types/lead.types";
import {
  LEAD_STATUS_LABELS,
  formatLeadLocation,
  getEmployeeById,
  getLocalDateInputValue,
} from "../utils/lead-helpers";
import { LeadDetailsDrawer } from "./LeadDetailsDrawer";
import { LeadStatusBadge } from "./LeadStatusBadge";

const emptySubscribe = () => () => {};
const columnHelper = createCrmColumnHelper<DeletedLeadRecord>();

function getRemainingRetentionDays(
  expiresAtIso: string,
  todayStr: string,
): number {
  const todayStartMs = Date.parse(`${todayStr}T00:00:00.000Z`);
  const expiresMs = Date.parse(expiresAtIso);
  if (!Number.isFinite(todayStartMs) || !Number.isFinite(expiresMs)) {
    return DELETED_LEAD_RETENTION_DAYS;
  }
  return Math.max(0, Math.ceil((expiresMs - todayStartMs) / 86_400_000));
}

export function DeletedLeadsView() {
  const {
    deletedLeads,
    employees,
    isLoading,
    restoreDeletedLeads,
    permanentlyDeleteLeads,
  } = useLeadsManagement();

  const todayStr = useSyncExternalStore(
    emptySubscribe,
    () => getLocalDateInputValue(),
    () => "2026-12-21",
  );

  const [search, setSearch] = useState("");
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [previewRecord, setPreviewRecord] = useState<DeletedLeadRecord | null>(
    null,
  );
  const [purgeTargets, setPurgeTargets] = useState<
    readonly DeletedLeadRecord[]
  >([]);

  const statusOptions = useMemo<FilterOption[]>(() => {
    const counts = new Map<LeadStatus, number>();
    for (const item of deletedLeads) {
      counts.set(
        item.previousStatus,
        (counts.get(item.previousStatus) ?? 0) + 1,
      );
    }
    return Array.from(counts.entries()).map(([status, count]) => ({
      value: status,
      label: LEAD_STATUS_LABELS[status],
      count,
    }));
  }, [deletedLeads]);

  const filteredDeleted = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deletedLeads.filter((item) => {
      if (
        statusFilters.length > 0 &&
        !statusFilters.includes(item.previousStatus)
      ) {
        return false;
      }
      if (!q) {
        return true;
      }
      const emp = getEmployeeById(employees, item.lead.assignedEmployeeId);
      const hay = [
        item.id,
        item.lead.businessName,
        item.lead.contactPerson,
        item.lead.phone,
        item.lead.businessCategory,
        formatLeadLocation(item.lead),
        item.previousStatus,
        emp?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [deletedLeads, employees, search, statusFilters]);

  const stats = useMemo(() => {
    let deletedToday = 0;
    let expiringSoon = 0;
    let preservedActivities = 0;

    for (const item of deletedLeads) {
      if (item.deletedAt.slice(0, 10) === todayStr) {
        deletedToday += 1;
      }
      const daysLeft = getRemainingRetentionDays(item.expiresAt, todayStr);
      if (daysLeft <= 2) {
        expiringSoon += 1;
      }
      preservedActivities +=
        item.calls.length + item.followUps.length + item.meetings.length;
    }

    return {
      total: deletedLeads.length,
      deletedToday,
      expiringSoon,
      preservedActivities,
    };
  }, [deletedLeads, todayStr]);

  const selectedIds = useMemo(
    () => Object.keys(rowSelection).filter((id) => Boolean(rowSelection[id])),
    [rowSelection],
  );

  const selectedRecords = useMemo(() => {
    const idSet = new Set(selectedIds);
    return filteredDeleted.filter((item) => idSet.has(item.id));
  }, [filteredDeleted, selectedIds]);

  const handleRestoreIds = (ids: readonly string[]) => {
    if (ids.length === 0) {
      return;
    }
    restoreDeletedLeads(ids);
    if (previewRecord && ids.includes(previewRecord.id)) {
      setPreviewRecord(null);
    }
    setRowSelection((prev) => {
      const next = { ...prev };
      for (const id of ids) {
        delete next[id];
      }
      return next;
    });
  };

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
        columnHelper.accessor((row) => row.lead.businessName, {
          id: "businessName",
          header: "Business & Contact",
          cell: ({ row }) => (
            <div className="min-w-[180px] max-w-[230px]">
              <p
                title={row.original.lead.businessName}
                className="truncate font-medium text-foreground"
              >
                {row.original.lead.businessName}
              </p>
              <p className="truncate text-xs text-muted-foreground tabular-nums">
                {row.original.lead.contactPerson || "No contact"} ·{" "}
                {row.original.lead.phone}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor("previousStatus", {
          header: "Last Status",
          cell: ({ getValue }) => <LeadStatusBadge status={getValue()} />,
        }),
        columnHelper.accessor((row) => formatLeadLocation(row.lead), {
          id: "location",
          header: "Location & Owner",
          cell: ({ row }) => {
            const owner = getEmployeeById(
              employees,
              row.original.lead.assignedEmployeeId,
            );
            return (
              <div className="min-w-[150px] text-xs">
                <p className="truncate font-medium text-foreground">
                  {formatLeadLocation(row.original.lead)}
                </p>
                <p className="truncate text-muted-foreground">
                  {owner ? owner.name : "Unassigned"}
                </p>
              </div>
            );
          },
        }),
        columnHelper.accessor("deletedAt", {
          header: "Deleted On",
          cell: ({ row }) => (
            <div className="whitespace-nowrap text-xs tabular-nums">
              <p className="font-medium text-foreground">
                {formatDate(row.original.deletedAt, "MMM d, yyyy · h:mm a")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                By {row.original.deletedByName}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor("expiresAt", {
          header: "7-Day Retention",
          cell: ({ row }) => {
            const daysLeft = getRemainingRetentionDays(
              row.original.expiresAt,
              todayStr,
            );
            return (
              <div className="flex flex-col items-start gap-1 whitespace-nowrap">
                <StatusBadge
                  tone={daysLeft <= 2 ? "warning" : "info"}
                  size="sm"
                  dot
                >
                  {daysLeft === 0
                    ? "Expires Today"
                    : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}
                </StatusBadge>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  Until {formatDate(row.original.expiresAt, "MMM d, yyyy")}
                </span>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "preserved",
          header: "Preserved History",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
              {row.original.calls.length} calls ·{" "}
              {row.original.followUps.length} f/u ·{" "}
              {row.original.meetings.length} mtg
            </span>
          ),
        }),
      ]),
    [employees, todayStr],
  );

  const hasFilters = search.trim().length > 0 || statusFilters.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales & Lead Management"
        title="Deleted History (7 Days)"
        badge={
          <StatusBadge tone="warning" size="sm">
            {deletedLeads.length} Recoverable
          </StatusBadge>
        }
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Sales & Lead Management", href: "/admin/leads" },
          { label: "Deleted History" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={"/admin/leads" as Route} />}
            className="h-9 gap-1.5 bg-surface shadow-xs"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to All Leads</span>
          </Button>
        }
      />

      <ResponsiveGrid columns={4} gap="md">
        <StatCard
          label="Deleted (Last 7 Days)"
          value={stats.total}
          icon={<Trash2 className="size-5" />}
          tone="primary"
          trend={{ value: "7d window", direction: "neutral" }}
        />
        <StatCard
          label="Deleted Today"
          value={stats.deletedToday}
          icon={<Clock className="size-5" />}
          tone="default"
          trend={{ value: formatDate(todayStr, "MMM d"), direction: "neutral" }}
        />
        <StatCard
          label="Expiring Within 48h"
          value={stats.expiringSoon}
          icon={<History className="size-5" />}
          tone={stats.expiringSoon > 0 ? "warning" : "default"}
          trend={{
            value: stats.expiringSoon > 0 ? "Restore soon" : "All safe",
            direction: "neutral",
          }}
        />
        <StatCard
          label="Preserved Activities"
          value={stats.preservedActivities}
          icon={<ShieldCheck className="size-5" />}
          tone="success"
          trend={{ value: "Calls, F/U & Mtgs", direction: "neutral" }}
        />
      </ResponsiveGrid>

      <Toolbar
        actions={
          hasFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilters([]);
              }}
              className="h-9 gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>
          ) : undefined
        }
      >
        <SearchInput
          value={search}
          onValueChange={setSearch}
          placeholder="Search deleted lead, contact, phone, location..."
          ariaLabel="Search deleted leads"
          className="w-full sm:w-80"
        />
        {statusOptions.length > 0 ? (
          <FilterDropdown
            label="Last Status"
            options={statusOptions}
            selectedValues={statusFilters}
            onChange={setStatusFilters}
          />
        ) : null}
      </Toolbar>

      {selectedRecords.length > 0 ? (
        <div
          role="region"
          aria-label="Bulk restore actions"
          className="flex flex-col gap-2.5 rounded-xl border border-primary/25 bg-accent/60 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <StatusBadge tone="info" size="md">
            {selectedRecords.length}{" "}
            {selectedRecords.length === 1 ? "lead" : "leads"} selected
          </StatusBadge>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() =>
                handleRestoreIds(selectedRecords.map((item) => item.id))
              }
              className="h-8 gap-1.5"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Restore Selected</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPurgeTargets(selectedRecords)}
              className="h-8 gap-1.5 border-danger/35 bg-surface text-danger hover:bg-danger/10"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Delete Forever</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setRowSelection({})}
              className="h-8 gap-1 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Button>
          </div>
        </div>
      ) : null}

      <ReusableDataTable
        data={filteredDeleted}
        columns={columns}
        getRowId={(row) => row.id}
        enableSorting
        enablePagination
        initialPageSize={10}
        pageSizeOptions={[10, 20, 50]}
        enableRowSelection
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        isLoading={isLoading}
        onRowClick={(row) => setPreviewRecord(row)}
        renderRowActions={(row) => (
          <ActionDropdown
            label={`${row.id} Restore Options`}
            onView={() => setPreviewRecord(row)}
            actions={[
              {
                id: "restore",
                label: "Restore Lead",
                icon: <RotateCcw className="size-4" />,
                onClick: () => handleRestoreIds([row.id]),
              },
            ]}
            onDelete={() => setPurgeTargets([row])}
            deleteLabel="Delete Forever"
          />
        )}
        emptyTitle="No deleted leads in the last 7 days"
        emptyDescription="Leads deleted from All Leads are stored here for 7 days with all calls, follow-ups, meetings, and activity timeline intact so you can inspect and restore them."
        emptyAction={
          hasFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilters([]);
              }}
            >
              Reset Filters
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={"/admin/leads" as Route} />}
            >
              Go to All Leads
            </Button>
          )
        }
      />

      <LeadDetailsDrawer
        open={previewRecord !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setPreviewRecord(null);
          }
        }}
        lead={previewRecord?.lead ?? null}
        employees={employees}
        calls={previewRecord?.calls ?? []}
        followUps={previewRecord?.followUps ?? []}
        meetings={previewRecord?.meetings ?? []}
        timeline={previewRecord?.timeline ?? []}
      />

      <ConfirmDialog
        open={purgeTargets.length > 0}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setPurgeTargets([]);
          }
        }}
        variant="danger"
        title={
          purgeTargets.length === 1
            ? `Permanently delete "${purgeTargets[0]?.lead.businessName}"?`
            : `Permanently delete ${purgeTargets.length} leads?`
        }
        description="This immediately removes the selected lead(s) and their deleted history from 7-day recovery. This action cannot be undone."
        confirmLabel="Delete Forever"
        onConfirm={() => {
          const ids = purgeTargets.map((item) => item.id);
          permanentlyDeleteLeads(ids);
          if (previewRecord && ids.includes(previewRecord.id)) {
            setPreviewRecord(null);
          }
          setRowSelection((prev) => {
            const next = { ...prev };
            for (const id of ids) {
              delete next[id];
            }
            return next;
          });
          setPurgeTargets([]);
        }}
      />
    </div>
  );
}
