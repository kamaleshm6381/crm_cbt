"use client";

import type { DragEvent } from "react";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  PipelineEnrichedOpportunity,
  SalesPipelineStage,
} from "../types/pipeline.types";
import {
  formatInrCurrency,
  PIPELINE_STAGE_CONFIG,
} from "../utils/pipeline.utils";
import { PipelineLeadCard } from "./PipelineLeadCard";

export interface PipelineColumnProps {
  readonly stage: SalesPipelineStage;
  readonly opportunities: readonly PipelineEnrichedOpportunity[];
  readonly draggingLeadId: string | null;
  readonly isDropTarget: boolean;
  readonly isDropValid: boolean | null;
  readonly onDragOverColumn: (
    event: DragEvent<HTMLDivElement>,
    stage: SalesPipelineStage,
  ) => void;
  readonly onDragLeaveColumn: (stage: SalesPipelineStage) => void;
  readonly onDropOnColumn: (
    event: DragEvent<HTMLDivElement>,
    stage: SalesPipelineStage,
  ) => void;
  readonly onCardDragStart: (
    event: DragEvent<HTMLDivElement>,
    opportunity: PipelineEnrichedOpportunity,
  ) => void;
  readonly onCardDragEnd: () => void;
  readonly onViewDetails: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onEditDealValue: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onLogCall: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onChangeStatus: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onAssignEmployee: (opportunity: PipelineEnrichedOpportunity) => void;
}

export function PipelineColumn({
  stage,
  opportunities,
  draggingLeadId,
  isDropTarget,
  isDropValid,
  onDragOverColumn,
  onDragLeaveColumn,
  onDropOnColumn,
  onCardDragStart,
  onCardDragEnd,
  onViewDetails,
  onEditDealValue,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
}: PipelineColumnProps) {
  const cfg = PIPELINE_STAGE_CONFIG[stage];
  const columnDealValue = opportunities.reduce(
    (sum, item) => sum + item.dealValueInr,
    0,
  );

  return (
    <div
      onDragOver={(event) => onDragOverColumn(event, stage)}
      onDragLeave={() => onDragLeaveColumn(stage)}
      onDrop={(event) => onDropOnColumn(event, stage)}
      data-stage={stage}
      className={cn(
        "flex min-h-[26rem] w-72 shrink-0 flex-col rounded-xl border border-t-4 border-border bg-surface-subtle/50 transition-colors",
        cfg.accentClass,
        isDropTarget && isDropValid === true
          ? "border-primary bg-primary/5 ring-2 ring-primary/25"
          : "",
        isDropTarget && isDropValid === false
          ? "border-danger bg-danger/5 ring-2 ring-danger/25"
          : "",
      )}
    >
      <div className="border-b border-border/80 bg-surface/80 px-3 py-2.5 rounded-t-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {cfg.isTerminal ? (
              <Lock
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            ) : null}
            <h3 className="truncate text-xs font-semibold tracking-wide text-foreground uppercase">
              {cfg.columnTitle}
            </h3>
          </div>
          <Badge variant="secondary" className="h-5 px-1.5 text-[11px] tabular-nums">
            {opportunities.length}
          </Badge>
        </div>

        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>Stage Value</span>
          <span className="font-semibold text-foreground tabular-nums">
            {formatInrCurrency(columnDealValue)}
          </span>
        </div>
      </div>

      <div className="flex-1 space-y-2.5 p-2.5">
        {opportunities.length === 0 ? (
          <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-border/80 px-3 text-center text-xs text-muted-foreground">
            {draggingLeadId
              ? isDropValid === false
                ? "Transition not permitted from current stage"
                : `Drop lead here to move to ${cfg.label}`
              : "No opportunities in this stage"}
          </div>
        ) : (
          opportunities.map((opportunity) => (
            <PipelineLeadCard
              key={opportunity.leadId}
              opportunity={opportunity}
              isDragging={draggingLeadId === opportunity.leadId}
              onDragStart={onCardDragStart}
              onDragEnd={onCardDragEnd}
              onViewDetails={onViewDetails}
              onEditDealValue={onEditDealValue}
              onLogCall={onLogCall}
              onChangeStatus={onChangeStatus}
              onAssignEmployee={onAssignEmployee}
            />
          ))
        )}
      </div>
    </div>
  );
}

