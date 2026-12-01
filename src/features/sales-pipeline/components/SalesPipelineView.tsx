"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useSearchParams } from "next/navigation";
import { BarChart3, ExternalLink, Kanban, Table2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePipeline } from "../hooks/usePipeline";
import { usePipelineAnalytics } from "../hooks/usePipelineAnalytics";
import { usePipelineFilters } from "../hooks/usePipelineFilters";
import type {
  PipelineEnrichedOpportunity,
  SalesPipelineStage,
} from "../types/pipeline.types";
import { computePipelineValueSummary } from "../utils/pipeline.utils";
import { OpportunityDetailsDrawer } from "./OpportunityDetailsDrawer";
import { OpportunityFormDialog } from "./OpportunityFormDialog";
import { PipelineAnalytics } from "./PipelineAnalytics";
import { PipelineBoard } from "./PipelineBoard";
import { PipelineFilters } from "./PipelineFilters";
import { PipelineOverview } from "./PipelineOverview";
import { PipelineTable } from "./PipelineTable";
import { PipelineValueCard } from "./PipelineValueCard";
import { StageTransitionDialog } from "./StageTransitionDialog";

type PipelineWorkspaceTab = "board" | "table" | "analytics";

export function SalesPipelineView() {
  const {
    opportunities,
    employees,
    overviewStats,
    valueSummary,
    clock,
    isLoading,
    moveOpportunityStage,
    updateOpportunityDetails,
    updateOpportunityPriority,
  } = usePipeline();

  const {
    filters,
    filteredOpportunities,
    dateError,
    hasActiveFilters,
    setSearch,
    setEmployeeId,
    setSources,
    setPriorities,
    setStages,
    setDateFrom,
    setDateTo,
    resetFilters,
  } = usePipelineFilters(opportunities);

  const analytics = usePipelineAnalytics(opportunities, employees);

  const searchParams = useSearchParams();
  const deepLinkedLeadId = searchParams.get("leadId");

  const [activeTab, setActiveTab] = useState<PipelineWorkspaceTab>("board");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(
    deepLinkedLeadId,
  );
  const [transitionDialogState, setTransitionDialogState] = useState<{
    readonly leadId: string;
    readonly presetTargetStage: SalesPipelineStage | null;
  } | null>(null);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);

  const selectedOpportunity = useMemo(
    () =>
      selectedLeadId
        ? (opportunities.find((item) => item.leadId === selectedLeadId) ?? null)
        : null,
    [opportunities, selectedLeadId],
  );

  const transitionOpportunity = useMemo(
    () =>
      transitionDialogState
        ? (opportunities.find(
            (item) => item.leadId === transitionDialogState.leadId,
          ) ?? null)
        : null,
    [opportunities, transitionDialogState],
  );

  const editingOpportunity = useMemo(
    () =>
      editingLeadId
        ? (opportunities.find((item) => item.leadId === editingLeadId) ?? null)
        : null,
    [editingLeadId, opportunities],
  );

  const activeValueSummary = useMemo(
    () =>
      hasActiveFilters
        ? computePipelineValueSummary(filteredOpportunities)
        : valueSummary,
    [filteredOpportunities, hasActiveFilters, valueSummary],
  );

  const handleViewDetails = (opportunity: PipelineEnrichedOpportunity) => {
    setSelectedLeadId(opportunity.leadId);
  };

  const handleRequestStageChange = (
    opportunity: PipelineEnrichedOpportunity,
    presetTargetStage: SalesPipelineStage | null = null,
  ) => {
    setTransitionDialogState({
      leadId: opportunity.leadId,
      presetTargetStage,
    });
  };

  const handleEditDealValue = (opportunity: PipelineEnrichedOpportunity) => {
    setEditingLeadId(opportunity.leadId);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Admin", href: "/admin/dashboard" },
          { label: "Sales Pipeline" },
        ]}
        title="Sales Pipeline"
        description="Track deal stages, weighted opportunity values (INR), Kanban movement, and sales conversion analytics connected directly to Lead Management."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              nativeButton={false}
              variant="outline"
              size="sm"
              render={
                <Link href={"/admin/leads" as Route}>
                  <ExternalLink className="size-3.5" />
                  Lead Management
                </Link>
              }
            />
          </div>
        }
      />

      <PipelineOverview stats={overviewStats} isLoading={isLoading} />

      <PipelineValueCard
        summary={activeValueSummary}
        isFiltered={hasActiveFilters}
      />

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div
          role="tablist"
          aria-label="Sales pipeline workspace views"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-subtle/70 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "board"}
            onClick={() => setActiveTab("board")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              activeTab === "board"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Kanban className="size-3.5" aria-hidden="true" />
            Kanban Board
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px] tabular-nums">
              {filteredOpportunities.length}
            </Badge>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "table"}
            onClick={() => setActiveTab("table")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              activeTab === "table"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Table2 className="size-3.5" aria-hidden="true" />
            Table View
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px] tabular-nums">
              {filteredOpportunities.length}
            </Badge>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "analytics"}
            onClick={() => setActiveTab("analytics")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              activeTab === "analytics"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <BarChart3 className="size-3.5" aria-hidden="true" />
            Sales Analytics
          </button>
        </div>

        <p className="text-xs text-muted-foreground">
          {overviewStats.totalPipelineLeads} linked CRM leads · INR currency
          baseline · Terminal stages locked by default
        </p>
      </div>

      {activeTab === "analytics" ? (
        <PipelineAnalytics
          dateFilter={analytics.dateFilter}
          onDateFilterChange={analytics.setDateFilter}
          rangeError={analytics.rangeError}
          resolvedRange={analytics.resolvedRange}
          periodOverview={analytics.periodOverview}
          periodValueSummary={analytics.periodValueSummary}
          stageDistribution={analytics.stageDistribution}
          monthlyConversionTrend={analytics.monthlyConversionTrend}
          employeePerformance={analytics.employeePerformance}
          revenueTrend={analytics.revenueTrend}
        />
      ) : (
        <div className="space-y-5">
          <PipelineFilters
            allOpportunities={opportunities}
            filteredCount={filteredOpportunities.length}
            employees={employees}
            filters={filters}
            dateError={dateError}
            hasActiveFilters={hasActiveFilters}
            onSearchChange={setSearch}
            onEmployeeChange={setEmployeeId}
            onSourcesChange={setSources}
            onPrioritiesChange={setPriorities}
            onStagesChange={setStages}
            onDateFromChange={setDateFrom}
            onDateToChange={setDateTo}
            onResetFilters={resetFilters}
          />

          {activeTab === "board" ? (
            <PipelineBoard
              opportunities={filteredOpportunities}
              onDirectStageMove={moveOpportunityStage}
              onRequestStageConfirmation={handleRequestStageChange}
              onViewDetails={handleViewDetails}
              onEditDealValue={handleEditDealValue}
            />
          ) : (
            <PipelineTable
              opportunities={filteredOpportunities}
              isLoading={isLoading}
              hasActiveFilters={hasActiveFilters}
              onViewDetails={handleViewDetails}
              onChangeStage={(item) => handleRequestStageChange(item, null)}
              onEditDealValue={handleEditDealValue}
              onResetFilters={resetFilters}
            />
          )}
        </div>
      )}

      <OpportunityDetailsDrawer
        open={Boolean(selectedOpportunity)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLeadId(null);
          }
        }}
        opportunity={selectedOpportunity}
        clock={clock}
        onChangeStage={(item) => handleRequestStageChange(item, null)}
        onEditDealValue={handleEditDealValue}
        onChangePriority={updateOpportunityPriority}
      />

      <StageTransitionDialog
        open={Boolean(transitionOpportunity)}
        onOpenChange={(open) => {
          if (!open) {
            setTransitionDialogState(null);
          }
        }}
        opportunity={transitionOpportunity}
        presetTargetStage={transitionDialogState?.presetTargetStage ?? null}
        onConfirmTransition={moveOpportunityStage}
      />

      <OpportunityFormDialog
        open={Boolean(editingOpportunity)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingLeadId(null);
          }
        }}
        opportunity={editingOpportunity}
        onSave={updateOpportunityDetails}
      />
    </div>
  );
}