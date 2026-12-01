"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  FormDatePicker,
  FormInput,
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
import { LEAD_MANAGEMENT_PRIORITIES } from "@/features/leads/types/lead.types";
import type { SelectOption } from "@/types";
import {
  opportunityValueSchema,
  type OpportunityValueFormValues,
} from "../schemas/opportunity.schema";
import type { PipelineEnrichedOpportunity } from "../types/pipeline.types";
import {
  computeWeightedPipelineValue,
  formatInrCurrency,
} from "../utils/pipeline.utils";
import { PipelineStageBadge } from "./PipelineStageBadge";

const PRIORITY_OPTIONS: readonly SelectOption[] =
  LEAD_MANAGEMENT_PRIORITIES.map((priority) => ({
    label: priority,
    value: priority,
  }));

export interface OpportunityFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly opportunity: PipelineEnrichedOpportunity | null;
  readonly onSave: (
    leadId: string,
    values: OpportunityValueFormValues,
  ) => void;
}

export function OpportunityFormDialog({
  open,
  onOpenChange,
  opportunity,
  onSave,
}: OpportunityFormDialogProps) {
  if (!opportunity) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <OpportunityFormContent
          key={`${opportunity.leadId}-${opportunity.updatedAt}`}
          opportunity={opportunity}
          onClose={() => onOpenChange(false)}
          onSave={onSave}
        />
      </DialogContent>
    </Dialog>
  );
}

function OpportunityFormContent({
  opportunity,
  onClose,
  onSave,
}: {
  readonly opportunity: PipelineEnrichedOpportunity;
  readonly onClose: () => void;
  readonly onSave: (
    leadId: string,
    values: OpportunityValueFormValues,
  ) => void;
}) {
  const form = useForm<OpportunityValueFormValues>({
    resolver: zodResolver(opportunityValueSchema),
    defaultValues: {
      dealValueInr: String(opportunity.dealValueInr),
      probabilityPct: String(opportunity.probabilityPct),
      expectedClosingDate: opportunity.expectedClosingDate,
      priority: opportunity.priority,
      contactEmail: opportunity.email ?? "",
      closingNote: opportunity.closingNote ?? "",
    },
  });

  const watchedValue = useWatch({
    control: form.control,
    name: "dealValueInr",
  });
  const watchedProb = useWatch({
    control: form.control,
    name: "probabilityPct",
  });

  const numericValue = Number(watchedValue);
  const numericProb = Number(watchedProb);
  const previewWeighted = computeWeightedPipelineValue(
    Number.isFinite(numericValue) ? numericValue : 0,
    Number.isFinite(numericProb) ? numericProb : 0,
  );

  const handleSubmit = form.handleSubmit((values) => {
    onSave(opportunity.leadId, values);
    onClose();
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
          <DialogTitle>Update Opportunity Value</DialogTitle>
          <PipelineStageBadge stage={opportunity.salesStage} size="sm" />
        </div>
        <DialogDescription className="sr-only">
          Manage estimated deal size (INR), closing timeline, win probability, and priority for{" "}
          <span className="font-medium text-foreground">
            {opportunity.companyName}
          </span>{" "}
          ({opportunity.opportunityId}).
        </DialogDescription>
      </DialogHeader>

      <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground">
            Weighted Pipeline Value Preview
          </span>
          <span className="font-semibold text-primary tabular-nums">
            {formatInrCurrency(previewWeighted)}
          </span>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormInput
          control={form.control}
          name="dealValueInr"
          label="Estimated Deal Value (INR)"
          type="number"
          min={0}
          step={1000}
          required
          placeholder="e.g., 240000"
        />

        <FormInput
          control={form.control}
          name="probabilityPct"
          label="Probability (%)"
          type="number"
          min={0}
          max={100}
          step={5}
          required
          placeholder="0 to 100"
        />

        <FormDatePicker
          control={form.control}
          name="expectedClosingDate"
          label="Expected Closing Date"
          required
        />

        <FormSelect
          control={form.control}
          name="priority"
          label="Priority"
          required
          options={PRIORITY_OPTIONS}
        />
      </div>

      <FormInput
        control={form.control}
        name="contactEmail"
        label="Contact Email (Optional)"
        type="email"
        placeholder="e.g., procurement@company.in"
      />

      <FormTextarea
        control={form.control}
        name="closingNote"
        label="Opportunity / Forecast Notes"
        rows={3}
        placeholder="Budget sign-off context, commercial terms, or blockers..."
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Save Opportunity</Button>
      </DialogFooter>
    </form>
  );
}

