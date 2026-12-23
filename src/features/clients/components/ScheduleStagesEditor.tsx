"use client";

import { Plus, Sparkles, Trash2, Lock } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CLIENT_INVOICE_TYPES,
  type ClientInvoiceType,
  type ScheduleStageDraftInput,
} from "../types/client.types";
import {
  formatInrAmount,
  INVOICE_TYPE_LABELS,
  validateStageDraftTotal,
} from "../utils/client.utils";

export interface EditableStageItem extends ScheduleStageDraftInput {
  readonly paidAmountInr?: number;
}

export interface ScheduleStagesEditorProps {
  readonly stages: readonly EditableStageItem[];
  readonly targetTotalInr: number;
  readonly onChange: (next: EditableStageItem[]) => void;
  readonly allowAddRemove?: boolean;
}

const SHORT_INVOICE_TYPE_LABELS: Record<ClientInvoiceType, string> = {
  INITIAL_QUOTATION: "Initial Quotation",
  ADVANCE: "Advance",
  MONTHLY_INSTALLMENT: "Monthly",
  MILESTONE: "Milestone",
  FINAL: "Final",
  RENEWAL: "Renewal",
  PAYMENT_RECEIPT: "Receipt",
};

export function ScheduleStagesEditor({
  stages,
  targetTotalInr,
  onChange,
  allowAddRemove = true,
}: ScheduleStagesEditorProps) {
  const { sumInr, differenceInr, isExact } = validateStageDraftTotal(
    stages,
    targetTotalInr,
  );

  const handleUpdate = (
    index: number,
    patch: Partial<EditableStageItem>,
  ) => {
    const next = stages.map((item, i) =>
      i === index ? { ...item, ...patch } : item,
    );
    onChange(next);
  };

  const handleRemove = (index: number) => {
    if (stages.length <= 1) return;
    const item = stages[index];
    if (item?.paidAmountInr && item.paidAmountInr > 0) return;
    onChange(stages.filter((_, i) => i !== index));
  };

  const handleAddStage = () => {
    const lastStage = stages[stages.length - 1];
    const remaining = Math.max(0, differenceInr);
    onChange([
      ...stages,
      {
        title: `Milestone Stage ${stages.length + 1}`,
        invoiceType: "MILESTONE",
        amountInr: remaining,
        dueDate: lastStage?.dueDate ?? new Date().toISOString().slice(0, 10),
        paidAmountInr: 0,
      },
    ]);
  };

  const handleMatchRemaining = () => {
    // Adjust the last unlocked stage so sum matches targetTotalInr cleanly
    const lastEditableIndex = [...stages]
      .reverse()
      .findIndex((s) => !(s.paidAmountInr && s.paidAmountInr > 0));
    if (lastEditableIndex === -1) return;
    const targetIdx = stages.length - 1 - lastEditableIndex;
    const targetStage = stages[targetIdx];
    if (!targetStage) return;
    const nextAmount = Math.max(1, targetStage.amountInr + differenceInr);
    handleUpdate(targetIdx, { amountInr: nextAmount });
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-foreground">
            Schedule Total:{" "}
            <span className="font-semibold tabular-nums">
              {formatInrAmount(sumInr)}
            </span>
          </span>
          <span className="text-muted-foreground">
            / Agreement {formatInrAmount(targetTotalInr)}
          </span>
          <StatusBadge tone={isExact ? "success" : "danger"} size="sm">
            {isExact
              ? "Matched"
              : differenceInr > 0
                ? `${formatInrAmount(differenceInr)} unallocated`
                : `${formatInrAmount(Math.abs(differenceInr))} over`}
          </StatusBadge>
        </div>

        <div className="flex items-center gap-1.5">
          {!isExact ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleMatchRemaining}
              className="h-7 gap-1 bg-surface px-2.5 text-xs"
            >
              <Sparkles className="size-3" />
              <span>Balance Last Stage</span>
            </Button>
          ) : null}
          {allowAddRemove ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddStage}
              className="h-7 gap-1 bg-surface px-2.5 text-xs"
            >
              <Plus className="size-3" />
              <span>Add Stage</span>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        {stages.map((stage, index) => {
          const paidFloor = stage.paidAmountInr ?? 0;
          const isPartiallyOrFullyPaid = paidFloor > 0;

          return (
            <div
              key={stage.id ?? `stage-${index}`}
              className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-card p-2.5 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-4">
                <label className="mb-1 block text-[10px] font-medium text-muted-foreground">
                  Stage {index + 1} Name
                </label>
                <Input
                  value={stage.title}
                  onChange={(e) => handleUpdate(index, { title: e.target.value })}
                  placeholder="e.g. Advance Payment"
                  className="h-8 text-xs"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-[10px] font-medium text-muted-foreground">
                  Invoice Type
                </label>
                <select
                  value={stage.invoiceType}
                  onChange={(e) =>
                    handleUpdate(index, {
                      invoiceType: e.target.value as ClientInvoiceType,
                    })
                  }
                  aria-label={INVOICE_TYPE_LABELS[stage.invoiceType]}
                  className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
                >
                  {CLIENT_INVOICE_TYPES.filter(
                    (t) => t !== "PAYMENT_RECEIPT",
                  ).map((t) => (
                    <option key={t} value={t}>
                      {SHORT_INVOICE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 flex items-center justify-between text-[10px] font-medium text-muted-foreground">
                  <span>Amount (₹)</span>
                  {isPartiallyOrFullyPaid ? (
                    <span className="inline-flex items-center gap-0.5 text-success">
                      <Lock className="size-2.5" /> Paid {formatInrAmount(paidFloor)}
                    </span>
                  ) : null}
                </label>
                <Input
                  type="number"
                  min={Math.max(1, paidFloor)}
                  value={stage.amountInr || ""}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    handleUpdate(index, {
                      amountInr: Number.isFinite(num)
                        ? Math.max(paidFloor, Math.round(num))
                        : paidFloor,
                    });
                  }}
                  className="h-8 text-xs tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[10px] font-medium text-muted-foreground">
                  Due Date
                </label>
                <Input
                  type="date"
                  value={stage.dueDate}
                  onChange={(e) =>
                    handleUpdate(index, { dueDate: e.target.value })
                  }
                  className="h-8 text-xs tabular-nums"
                />
              </div>

              <div className="flex items-end justify-end sm:col-span-1 sm:pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={
                    !allowAddRemove ||
                    stages.length <= 1 ||
                    isPartiallyOrFullyPaid
                  }
                  onClick={() => handleRemove(index)}
                  title={
                    isPartiallyOrFullyPaid
                      ? "Cannot remove stage with recorded payments"
                      : "Remove stage"
                  }
                  className="size-8 text-muted-foreground hover:text-danger disabled:opacity-40"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
