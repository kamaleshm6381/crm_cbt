"use client";

import { useMemo, useState, type DragEvent } from "react";
import { AlertCircle, X } from "lucide-react";
import { ContentCard } from "@/components/layout/content-card";
import { Button } from "@/components/ui/button";
import {
  SALES_PIPELINE_STAGES,
  type PipelineEnrichedOpportunity,
  type SalesPipelineStage,
} from "../types/pipeline.types";
import { validateStageTransition } from "../utils/pipeline.utils";
import { PipelineColumn } from "./PipelineColumn";

export interface PipelineBoardProps {
  readonly opportunities: readonly PipelineEnrichedOpportunity[];
  readonly onDirectStageMove: (input: {
    readonly leadId: string;
    readonly toStage: SalesPipelineStage;
  }) => { readonly ok: boolean; readonly error: string | null };
  readonly onRequestStageConfirmation: (
    opportunity: PipelineEnrichedOpportunity,
    targetStage?: SalesPipelineStage | null,
  ) => void;
  readonly onViewDetails: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onEditDealValue: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onLogCall: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onChangeStatus: (opportunity: PipelineEnrichedOpportunity) => void;
  readonly onAssignEmployee: (opportunity: PipelineEnrichedOpportunity) => void;
}

export function PipelineBoard({
  opportunities,
  onDirectStageMove,
  onRequestStageConfirmation,
  onViewDetails,
  onEditDealValue,
  onLogCall,
  onChangeStatus,
  onAssignEmployee,
}: PipelineBoardProps) {
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [hoverStage, setHoverStage] = useState<SalesPipelineStage | null>(null);
  const [validationBanner, setValidationBanner] = useState<string | null>(null);

  const draggingOpportunity = useMemo(
    () =>
      draggingLeadId
        ? (opportunities.find((item) => item.leadId === draggingLeadId) ??
          null)
        : null,
    [draggingLeadId, opportunities],
  );

  const opportunitiesByStage = useMemo(() => {
    const grouped: Record<SalesPipelineStage, PipelineEnrichedOpportunity[]> = {
      NEW_LEAD: [],
      CONTACTED: [],
      INTERESTED: [],
      FOLLOW_UP: [],
      MEETING_SCHEDULED: [],
      PROPOSAL_SENT: [],
      NEGOTIATION: [],
      CONVERTED: [],
      LOST: [],
    };

    for (const item of opportunities) {
      grouped[item.salesStage].push(item);
    }

    return grouped;
  }, [opportunities]);

  const handleCardDragStart = (
    event: DragEvent<HTMLDivElement>,
    opportunity: PipelineEnrichedOpportunity,
  ) => {
    setValidationBanner(null);
    setDraggingLeadId(opportunity.leadId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", opportunity.leadId);
  };

  const handleCardDragEnd = () => {
    setDraggingLeadId(null);
    setHoverStage(null);
  };

  const handleDragOverColumn = (
    event: DragEvent<HTMLDivElement>,
    stage: SalesPipelineStage,
  ) => {
    event.preventDefault();
    if (hoverStage !== stage) {
      setHoverStage(stage);
    }
  };

  const handleDragLeaveColumn = (stage: SalesPipelineStage) => {
    if (hoverStage === stage) {
      setHoverStage(null);
    }
  };

  const handleDropOnColumn = (
    event: DragEvent<HTMLDivElement>,
    targetStage: SalesPipelineStage,
  ) => {
    event.preventDefault();
    const droppedLeadId =
      event.dataTransfer.getData("text/plain") || draggingLeadId;

    setDraggingLeadId(null);
    setHoverStage(null);

    if (!droppedLeadId) {
      return;
    }

    const item = opportunities.find((opp) => opp.leadId === droppedLeadId);
    if (!item || item.salesStage === targetStage) {
      return;
    }

    const validation = validateStageTransition(item.salesStage, targetStage);

    if (validation.isReopen && validation.canReopen) {
      onRequestStageConfirmation(item, targetStage);
      return;
    }

    if (!validation.valid) {
      setValidationBanner(
        validation.reason ??
          "Invalid stage transition: opportunity remains in its current stage.",
      );
      return;
    }

    if (validation.requiresConfirmation) {
      onRequestStageConfirmation(item, targetStage);
      return;
    }

    const result = onDirectStageMove({
      leadId: item.leadId,
      toStage: targetStage,
    });

    if (!result.ok) {
      setValidationBanner(result.error);
    } else {
      setValidationBanner(null);
    }
  };

  return (
    <ContentCard
      title="Kanban Sales Pipeline"
      description="Drag opportunities horizontally across validated sales stages. Important milestones, losses, and terminal reopens require confirmation."
      noPadding
    >
      {validationBanner ? (
        <div
          role="alert"
          className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-lg border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs text-danger"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            {validationBanner}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setValidationBanner(null)}
            className="size-6 shrink-0 text-danger hover:bg-danger/15"
            aria-label="Dismiss stage transition warning"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      ) : null}

      <div className="overflow-x-auto p-5">
        <div className="flex min-w-max gap-3.5 pb-1">
          {SALES_PIPELINE_STAGES.map((stage) => {
            const dropValidation =
              draggingOpportunity && hoverStage === stage
                ? validateStageTransition(
                    draggingOpportunity.salesStage,
                    stage,
                    { allowAdminReopen: true },
                  )
                : null;

            return (
              <PipelineColumn
                key={stage}
                stage={stage}
                opportunities={opportunitiesByStage[stage]}
                draggingLeadId={draggingLeadId}
                isDropTarget={hoverStage === stage}
                isDropValid={dropValidation ? dropValidation.valid : null}
                onDragOverColumn={handleDragOverColumn}
                onDragLeaveColumn={handleDragLeaveColumn}
                onDropOnColumn={handleDropOnColumn}
                onCardDragStart={handleCardDragStart}
                onCardDragEnd={handleCardDragEnd}
                onViewDetails={onViewDetails}
                onEditDealValue={onEditDealValue}
                onLogCall={onLogCall}
                onChangeStatus={onChangeStatus}
                onAssignEmployee={onAssignEmployee}
              />
            );
          })}
        </div>
      </div>
    </ContentCard>
  );
}

