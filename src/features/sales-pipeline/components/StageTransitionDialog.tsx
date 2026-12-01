"use client";

import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, ArrowRight, ShieldAlert } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import {
  FormCheckbox,
  FormSelect,
  FormTextarea,
} from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SelectOption } from "@/types";
import {
  createStageTransitionSchema,
  type StageTransitionFormValues,
} from "../schemas/opportunity.schema";
import type {
  PipelineEnrichedOpportunity,
  SalesPipelineStage,
} from "../types/pipeline.types";
import {
  formatInrCurrency,
  getAllowedNextStages,
  isTerminalStage,
  PIPELINE_STAGE_CONFIG,
} from "../utils/pipeline.utils";
import { PipelineStageBadge } from "./PipelineStageBadge";

export interface StageTransitionDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly opportunity: PipelineEnrichedOpportunity | null;
  readonly presetTargetStage?: SalesPipelineStage | null;
  readonly onConfirmTransition: (input: {
    readonly leadId: string;
    readonly toStage: SalesPipelineStage;
    readonly allowAdminReopen: boolean;
    readonly note: string;
  }) => { readonly ok: boolean; readonly error: string | null };
}

export function StageTransitionDialog({
  open,
  onOpenChange,
  opportunity,
  presetTargetStage = null,
  onConfirmTransition,
}: StageTransitionDialogProps) {
  if (!opportunity) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <StageTransitionFormContent
          key={`${opportunity.leadId}-${opportunity.salesStage}-${presetTargetStage ?? "select"}`}
          opportunity={opportunity}
          presetTargetStage={presetTargetStage}
          onClose={() => onOpenChange(false)}
          onConfirmTransition={onConfirmTransition}
        />
      </DialogContent>
    </Dialog>
  );
}

function StageTransitionFormContent({
  opportunity,
  presetTargetStage,
  onClose,
  onConfirmTransition,
}: {
  readonly opportunity: PipelineEnrichedOpportunity;
  readonly presetTargetStage: SalesPipelineStage | null;
  readonly onClose: () => void;
  readonly onConfirmTransition: StageTransitionDialogProps["onConfirmTransition"];
}) {
  const fromTerminal = isTerminalStage(opportunity.salesStage);
  const validTargets = useMemo(
    () => getAllowedNextStages(opportunity.salesStage, true),
    [opportunity.salesStage],
  );

  const initialTarget =
    presetTargetStage && validTargets.includes(presetTargetStage)
      ? presetTargetStage
      : (validTargets[0] ?? opportunity.salesStage);

  const targetOptions: readonly SelectOption[] = useMemo(
    () =>
      validTargets.map((stage) => ({
        value: stage,
        label: PIPELINE_STAGE_CONFIG[stage].label,
      })),
    [validTargets],
  );

  const requireNote = fromTerminal || initialTarget === "LOST";
  const schema = useMemo(
    () =>
      createStageTransitionSchema({
        requireNote,
        requireAdminReopenConfirm: fromTerminal,
      }),
    [fromTerminal, requireNote],
  );

  const form = useForm<StageTransitionFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      targetStage: initialTarget,
      note: "",
      adminReopenConfirmed: false,
    },
  });

  const watchedTarget = useWatch({
    control: form.control,
    name: "targetStage",
  });

  const effectiveTarget = watchedTarget ?? initialTarget;
  const isMovingToLost = effectiveTarget === "LOST";
  const isMovingToConverted = effectiveTarget === "CONVERTED";

  const handleSubmit = form.handleSubmit((values) => {
    if ((fromTerminal || values.targetStage === "LOST") && values.note.trim().length < 5) {
      form.setError("note", {
        message: "Provide a brief reason (at least 5 characters) for closing as Lost or reopening.",
      });
      return;
    }

    const result = onConfirmTransition({
      leadId: opportunity.leadId,
      toStage: values.targetStage,
      allowAdminReopen: fromTerminal ? values.adminReopenConfirmed : false,
      note: values.note.trim(),
    });

    if (!result.ok) {
      form.setError("targetStage", {
        message: result.error ?? "Stage transition failed validation.",
      });
      return;
    }

    onClose();
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>
          {fromTerminal ? "Reopen Terminal Opportunity" : "Update Sales Stage"}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {opportunity.companyName} ({opportunity.opportunityId} ·{" "}
          {formatInrCurrency(opportunity.dealValueInr)}). Changing sales stage never overwrites existing Lead Call Outcomes.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-subtle/60 px-3 py-2.5 text-xs">
        <PipelineStageBadge
          stage={opportunity.salesStage}
          showTerminalLock={fromTerminal}
        />
        <ArrowRight className="size-3.5 text-muted-foreground" />
        <PipelineStageBadge stage={effectiveTarget} />
      </div>

      {fromTerminal ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-warning/35 bg-warning/10 p-3 text-xs text-foreground">
          <ShieldAlert
            className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-warning"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">Terminal Stage Protection</p>
            <p className="mt-0.5 text-muted-foreground">
              Opportunities in {PIPELINE_STAGE_CONFIG[opportunity.salesStage].label} are locked unless an authorized admin confirms reopening and logs a reason.
            </p>
          </div>
        </div>
      ) : isMovingToConverted ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-foreground">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-success"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">Confirm Deal Conversion</p>
            <p className="mt-0.5 text-muted-foreground">
              Moving to Converted records {formatInrCurrency(opportunity.dealValueInr)} as closed-won revenue and locks further stage changes unless reopened by an admin.
            </p>
          </div>
        </div>
      ) : isMovingToLost ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-foreground">
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-danger"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">Confirm Lost Opportunity</p>
            <p className="mt-0.5 text-muted-foreground">
              Provide a brief reason below so the sales team can audit disqualifications or competitor losses.
            </p>
          </div>
        </div>
      ) : null}

      <FormSelect
        control={form.control}
        name="targetStage"
        label="Target Sales Stage"
        required
        options={targetOptions}
      />

      {fromTerminal ? (
        <FormCheckbox
          control={form.control}
          name="adminReopenConfirmed"
          label="Authorize Admin Reopen"
          description="I confirm as an authorized CRM admin that this closed opportunity should return to the active pipeline."
          required
        />
      ) : null}

      <FormTextarea
        control={form.control}
        name="note"
        label={
          fromTerminal || isMovingToLost
            ? "Reason / Transition Note"
            : "Transition Note (Optional)"
        }
        required={fromTerminal || isMovingToLost}
        rows={3}
        placeholder={
          fromTerminal
            ? "Explain why the closed opportunity is being reopened..."
            : isMovingToLost
              ? "e.g., Selected alternative vendor or deferred budget to next quarter..."
              : "Commercial summary, customer approval note, or next steps..."
        }
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant={isMovingToLost ? "destructive" : "default"}
        >
          {fromTerminal
            ? "Confirm & Reopen"
            : isMovingToConverted
              ? "Confirm Conversion"
              : isMovingToLost
                ? "Confirm Lost"
                : "Update Stage"}
        </Button>
      </DialogFooter>
    </form>
  );
}

