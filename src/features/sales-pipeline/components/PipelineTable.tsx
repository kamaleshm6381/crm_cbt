"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  ArrowRightLeft,
  Download,
  ExternalLink,
  IndianRupee,
} from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import { ContentCard } from "@/components/layout/content-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LeadPriorityBadge } from "@/features/leads/components/LeadStatusBadge";
import { downloadCsvFile } from "@/lib/csv";
import { formatDate, getInitials } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { PipelineEnrichedOpportunity } from "../types/pipeline.types";
import {
  buildPipelineCsvContent,
  formatInrCurrency,
  isTerminalStage,
} from "../utils/pipeline.utils";
import { PipelineStageBadge } from "./PipelineStageBadge";

const columnHelper = createCrmColumnHelper<PipelineEnrichedOpportunity>();

export interface PipelineTableProps {
  readonly opportunities: readonly PipelineEnrichedOpportunity[];
  readonly isLoading?: boolean;
  readonly hasActiveFilters?: boolean;
  readonly onViewDetails: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onChangeStage: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onEditDealValue: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onResetFilters: () => void;
}

export function PipelineTable({
  opportunities,
  isLoading = false,
  hasActiveFilters = false,
  onViewDetails,
  onChangeStage,
  onEditDealValue,
  onResetFilters,
}: PipelineTableProps) {
  const router = useRouter();

  const handleExportCsv = () => {
    const csv = buildPipelineCsvContent(opportunities);
    downloadCsvFile("code-baza-sales-pipeline.csv", csv);
  };

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => row.leadId, {
          id: "leadId",
          header: "Lead ID",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              <span className="font-mono text-xs font-medium text-foreground">
                {row.original.leadId}
              </span>
              <p className="font-mono text-[11px] text-muted-foreground">
                {row.original.opportunityId}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.customerName, {
          id: "customerName",
          header: "Customer Name",
          cell: ({ row }) => (
            <div className="min-w-36">
              <p className="truncate font-medium text-foreground">
                {row.original.customerName}
              </p>
              <p className="truncate text-xs text-muted-foreground tabular-nums">
                {row.original.phoneNumber}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.companyName, {
          id: "companyName",
          header: "Company",
          cell: ({ row }) => (
            <div className="min-w-44">
              <p className="truncate font-medium text-foreground">
                {row.original.companyName}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <LeadPriorityBadge
                  priority={row.original.priority}
                  size="sm"
                />
              </div>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.assignedEmployeeName, {
          id: "employee",
          header: "Employee",
          cell: ({ row }) => (
            <div className="flex items-center gap-2 whitespace-nowrap">
              <Avatar className="size-7 border border-border">
                <AvatarFallback className="bg-primary/10 text-[11px] font-medium text-primary">
                  {getInitials(row.original.assignedEmployeeName)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-foreground">
                {row.original.assignedEmployeeName}
              </span>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.salesStage, {
          id: "salesStage",
          header: "Current Sales Stage",
          cell: ({ row }) => (
            <PipelineStageBadge
              stage={row.original.salesStage}
              showTerminalLock
            />
          ),
        }),
        columnHelper.accessor((row) => row.dealValueInr, {
          id: "dealValueInr",
          header: "Estimated Deal Value",
          cell: ({ row }) => (
            <div className="whitespace-nowrap">
              <p className="font-semibold text-foreground tabular-nums">
                {formatInrCurrency(row.original.dealValueInr)}
              </p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {row.original.probabilityPct}% · Wtd{" "}
                {formatInrCurrency(row.original.weightedValueInr)}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.leadSource, {
          id: "leadSource",
          header: "Lead Source",
          cell: ({ row }) => (
            <Badge variant="outline" className="whitespace-nowrap font-normal">
              {row.original.leadSource}
            </Badge>
          ),
        }),
        columnHelper.accessor((row) => row.lastContactAt ?? "", {
          id: "lastContactAt",
          header: "Last Contact",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
              {row.original.lastContactAt
                ? formatDate(row.original.lastContactAt, "MMM d, yyyy")
                : "No calls yet"}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.nextFollowUpAt ?? "", {
          id: "nextFollowUpAt",
          header: "Next Follow-up",
          cell: ({ row }) => {
            const isOverdue = row.original.nextFollowUpStatus === "OVERDUE";
            return row.original.nextFollowUpAt ? (
              <span
                className={cn(
                  "whitespace-nowrap text-xs tabular-nums",
                  isOverdue ? "font-medium text-danger" : "text-foreground",
                )}
              >
                {formatDate(row.original.nextFollowUpAt, "MMM d, h:mm a")}
                {isOverdue ? " (Overdue)" : ""}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">None</span>
            );
          },
        }),
      ]),
    [],
  );

  return (
    <ContentCard
      title="Pipeline Table View"
      description="Structured CRM view of opportunities linked 1:1 with Lead Management records."
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          disabled={opportunities.length === 0}
          className="gap-1.5"
        >
          <Download className="size-3.5" />
          Export CSV
        </Button>
      }
      noPadding
    >
      <div className="p-5 pt-3">
        <ReusableDataTable
          data={opportunities}
          columns={columns}
          getRowId={(row) => row.leadId}
          enableSorting
          enablePagination
          initialPageSize={10}
          pageSizeOptions={[10, 20, 50]}
          isLoading={isLoading}
          onRowClick={onViewDetails}
          actionsHeaderLabel="Actions"
          renderRowActions={(row) => (
            <ActionDropdown
              label={`${row.leadId} Pipeline Actions`}
              viewLabel="View Opportunity"
              editLabel="Edit Deal Value"
              onView={() => onViewDetails(row)}
              onEdit={() => onEditDealValue(row)}
              actions={[
                {
                  id: "change-stage",
                  label: isTerminalStage(row.salesStage)
                    ? "Reopen Opportunity"
                    : "Change Sales Stage",
                  icon: <ArrowRightLeft className="size-4" />,
                  onClick: () => onChangeStage(row),
                },
                {
                  id: "edit-value",
                  label: "Update Forecast & Value",
                  icon: <IndianRupee className="size-4" />,
                  onClick: () => onEditDealValue(row),
                },
                {
                  id: "open-lead",
                  label: "Open Original Lead",
                  icon: <ExternalLink className="size-4" />,
                  separatorBefore: true,
                  onClick: () =>
                    router.push(`/admin/leads?leadId=${row.leadId}` as Route),
                },
              ]}
            />
          )}
          emptyTitle="No opportunities matched your pipeline filters"
          emptyDescription={
            hasActiveFilters
              ? "Adjust or clear active pipeline filters to view all matching opportunities."
              : "Leads added in Lead Management or Location Explorer will populate the sales pipeline automatically."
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
      </div>
    </ContentCard>
  );
}

