"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type {
  ClientContractRecord,
  PaymentScheduleStageRecord,
  ScheduleStageDraftInput,
} from "../types/client.types";
import { formatInrAmount, validateStageDraftTotal } from "../utils/client.utils";
import {
  ScheduleStagesEditor,
  type EditableStageItem,
} from "./ScheduleStagesEditor";

export interface ReviseScheduleDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly contract: ClientContractRecord | null;
  readonly stages: readonly PaymentScheduleStageRecord[];
  readonly onSubmit: (params: {
    readonly contractId: string;
    readonly revisedStages: readonly ScheduleStageDraftInput[];
    readonly reason: string;
  }) => { readonly ok: boolean; readonly error?: string };
}

function ReviseScheduleBody({
  contract,
  initialStages,
  onClose,
  onSubmit,
}: {
  readonly contract: ClientContractRecord;
  readonly initialStages: readonly PaymentScheduleStageRecord[];
  readonly onClose: () => void;
  readonly onSubmit: ReviseScheduleDialogProps["onSubmit"];
}) {
  const effectiveTotal =
    contract.totalQuotationAmountInr + contract.authorizedAdjustmentInr;
  const [drafts, setDrafts] = useState<EditableStageItem[]>(() =>
    [...initialStages]
      .sort((a, b) => a.sequence - b.sequence)
      .map((s) => ({
        id: s.id,
        title: s.title,
        invoiceType: s.invoiceType,
        amountInr: s.amountInr,
        dueDate: s.dueDate,
        notes: s.notes,
        paidAmountInr: s.paidAmountInr,
      })),
  );
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    if (reason.trim().length < 3) {
      setError("Please enter a short audit reason for modifying the schedule.");
      return;
    }
    const { isExact, differenceInr } = validateStageDraftTotal(
      drafts,
      effectiveTotal,
    );
    if (!isExact) {
      setError(
        `Stages must sum to ${formatInrAmount(effectiveTotal)} (difference ${formatInrAmount(differenceInr)}).`,
      );
      return;
    }
    const res = onSubmit({
      contractId: contract.id,
      revisedStages: drafts,
      reason: reason.trim(),
    });
    if (!res.ok) {
      setError(res.error ?? "Failed to update schedule.");
      return;
    }
    onClose();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <p className="font-semibold text-foreground">
          {contract.quotationNumber} · {contract.title}
        </p>
        <p className="text-muted-foreground">
          Stages with collected payments stay locked at or above paid amounts,
          and all earlier invoices remain preserved in invoice history.
        </p>
      </div>

      <ScheduleStagesEditor
        stages={drafts}
        targetTotalInr={effectiveTotal}
        onChange={(next) => {
          setError(null);
          setDrafts(next);
        }}
        allowAddRemove
      />

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">
          Reason for Schedule Change (Audit Trail) *
        </label>
        <Input
          value={reason}
          onChange={(e) => {
            setError(null);
            setReason(e.target.value);
          }}
          placeholder="e.g. Client requested splitting final milestone into 2 monthly dates"
          className="h-9 text-xs"
        />
      </div>

      {error ? (
        <p className="text-xs font-medium text-danger">{error}</p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={handleSave}>
          Save Revised Schedule
        </Button>
      </DialogFooter>
    </div>
  );
}

export function ReviseScheduleDialog({
  open,
  onOpenChange,
  contract,
  stages,
  onSubmit,
}: ReviseScheduleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Modify Payment Schedule</DialogTitle>
          <DialogDescription className="sr-only">
            Edit unpaid installment amounts and due dates while preserving
            payment history and existing invoices.
          </DialogDescription>
        </DialogHeader>

        {open && contract ? (
          <ReviseScheduleBody
            key={contract.id}
            contract={contract}
            initialStages={stages}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
