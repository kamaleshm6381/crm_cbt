"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import {
  FormCheckbox,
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
import { Input } from "@/components/ui/input";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { getLocalDateInputValue } from "@/features/leads/utils/lead-helpers";
import type { SelectOption } from "@/types";
import {
  contractConversionSchema,
  type ContractConversionFormValues,
} from "../schemas/client.schema";
import {
  CLIENT_PAYMENT_METHODS,
  PAYMENT_PLAN_TYPES,
  type ClientRecord,
  type PaymentPlanType,
  type QuotationLineItem,
} from "../types/client.types";
import {
  addYearsIso,
  buildScheduleDrafts,
  formatInrAmount,
  PAYMENT_METHOD_LABELS,
  PAYMENT_PLAN_LABELS,
  validateStageDraftTotal,
} from "../utils/client.utils";
import {
  ScheduleStagesEditor,
  type EditableStageItem,
} from "./ScheduleStagesEditor";

const PLAN_OPTIONS: readonly SelectOption[] = PAYMENT_PLAN_TYPES.map((p) => ({
  value: p,
  label: PAYMENT_PLAN_LABELS[p],
}));

const PAYMENT_METHOD_OPTIONS: readonly SelectOption[] =
  CLIENT_PAYMENT_METHODS.map((m) => ({
    value: m,
    label: PAYMENT_METHOD_LABELS[m],
  }));

export interface ContractConversionDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly lead?: LeadRecord | null;
  readonly existingClient?: ClientRecord | null;
  readonly defaultQuotationNumber: string;
  readonly showArchivePreviousOption?: boolean;
  readonly submitLabel?: string;
  readonly secondarySubmitLabel?: string;
  readonly onSubmit: (params: {
    readonly values: ContractConversionFormValues;
    readonly lineItems: readonly QuotationLineItem[];
    readonly stagesDraft: readonly EditableStageItem[];
    readonly archivePreviousContract: boolean;
    readonly goToClients: boolean;
  }) => { readonly ok: boolean; readonly error?: string };
}

function ContractConversionFormBody({
  lead,
  existingClient,
  defaultQuotationNumber,
  showArchivePreviousOption,
  submitLabel = "Save Contract & Schedule",
  secondarySubmitLabel,
  onClose,
  onSubmit,
}: {
  readonly lead?: LeadRecord | null;
  readonly existingClient?: ClientRecord | null;
  readonly defaultQuotationNumber: string;
  readonly showArchivePreviousOption?: boolean;
  readonly submitLabel?: string;
  readonly secondarySubmitLabel?: string;
  readonly onClose: () => void;
  readonly onSubmit: ContractConversionDialogProps["onSubmit"];
}) {
  const todayStr = getLocalDateInputValue();
  const oneYearLater = addYearsIso(todayStr, 1);

  const initialTitle =
    existingClient?.requiredService ??
    lead?.requiredService ??
    "CRM Software & Implementation";
  const initialDetails =
    lead?.description ??
    existingClient?.notes ??
    `${initialTitle} — licensing, onboarding & support`;
  const initialTotal = 120000;

  const [lineItems, setLineItems] = useState<QuotationLineItem[]>([
    {
      id: "LI-1",
      description: initialTitle,
      quantity: 1,
      unitPriceInr: initialTotal,
      totalInr: initialTotal,
    },
  ]);
  const [stages, setStages] = useState<EditableStageItem[]>(() =>
    buildScheduleDrafts({
      planType: "CUSTOM_SCHEDULE",
      totalAmountInr: initialTotal,
      startDate: todayStr,
      months: 3,
    }).map((s) => ({ ...s })),
  );
  const [archivePrev, setArchivePrev] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const form = useForm<ContractConversionFormValues>({
    resolver: zodResolver(contractConversionSchema),
    defaultValues: {
      quotationNumber: defaultQuotationNumber,
      contractTitle: initialTitle,
      serviceDetails: initialDetails,
      totalQuotationAmountInr: String(initialTotal),
      startDate: todayStr,
      endDate: oneYearLater,
      paymentTerms: "40% Advance, 30% Development, 15% Testing, 15% Final",
      paymentPlanType: "CUSTOM_SCHEDULE",
      installmentMonths: "3",
      immediatePaid: true,
      immediatePaymentMethod: "BANK_TRANSFER",
      immediateReferenceNo: "",
      autoRenewalEnabled: true,
      yearlyRenewalAmountInr: String(Math.round(initialTotal * 0.35)),
      nextRenewalDate: oneYearLater,
      notes: "",
    },
  });

  const watchedPlan = useWatch({
    control: form.control,
    name: "paymentPlanType",
  });
  const watchedTotalStr = useWatch({
    control: form.control,
    name: "totalQuotationAmountInr",
  });
  const watchedMonthsStr = useWatch({
    control: form.control,
    name: "installmentMonths",
  });
  const watchedStartDate = useWatch({
    control: form.control,
    name: "startDate",
  });
  const watchedImmediatePaid = useWatch({
    control: form.control,
    name: "immediatePaid",
  });
  const watchedAutoRenewal = useWatch({
    control: form.control,
    name: "autoRenewalEnabled",
  });

  const numericTotal = Math.max(
    0,
    Math.round(Number(watchedTotalStr) || 0),
  );

  const regenerateSchedule = (
    planType: PaymentPlanType,
    totalInr: number,
    monthsCount: number,
    start: string,
  ) => {
    setScheduleError(null);
    setStages(
      buildScheduleDrafts({
        planType,
        totalAmountInr: totalInr,
        startDate: start,
        months: monthsCount,
      }).map((s) => ({ ...s })),
    );
  };

  const syncLineItemsTotal = (nextItems: QuotationLineItem[]) => {
    setLineItems(nextItems);
    const sum = nextItems.reduce((s, li) => s + li.totalInr, 0);
    if (sum > 0) {
      form.setValue("totalQuotationAmountInr", String(sum), {
        shouldValidate: true,
      });
      const m = Number.parseInt(watchedMonthsStr, 10) || 3;
      regenerateSchedule(watchedPlan, sum, m, watchedStartDate || todayStr);
    }
  };

  const handlePlanChange = (nextPlan: PaymentPlanType) => {
    form.setValue("paymentPlanType", nextPlan, { shouldValidate: true });
    const m = Number.parseInt(watchedMonthsStr, 10) || 3;
    regenerateSchedule(
      nextPlan,
      numericTotal,
      m,
      watchedStartDate || todayStr,
    );
  };

  const handleSubmitForm = (goToClients: boolean) =>
    form.handleSubmit((values) => {
      const total = Math.round(Number(values.totalQuotationAmountInr));
      const { isExact, differenceInr } = validateStageDraftTotal(stages, total);
      if (!isExact) {
        setScheduleError(
          `Installment total must equal quotation amount (${formatInrAmount(total)}). Difference: ${formatInrAmount(differenceInr)}.`,
        );
        return;
      }
      const res = onSubmit({
        values,
        lineItems,
        stagesDraft: stages,
        archivePreviousContract: archivePrev,
        goToClients,
      });
      if (!res.ok) {
        setScheduleError(res.error ?? "Unable to save contract.");
        return;
      }
      onClose();
    });

  const displayName =
    existingClient?.businessName ?? lead?.businessName ?? "Client";
  const displaySub = existingClient
    ? `${existingClient.id} · ${existingClient.contactPerson} · ${existingClient.phone}`
    : lead
      ? `${lead.id} · ${lead.contactPerson} · ${lead.phone} · ${lead.town}`
      : "";

  return (
    <form
      onSubmit={handleSubmitForm(false)}
      className="space-y-5"
      noValidate
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle/60 px-3.5 py-2.5 text-xs">
        <div>
          <p className="font-semibold text-foreground">{displayName}</p>
          <p className="text-muted-foreground">{displaySub}</p>
        </div>
        {lead ? (
          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
            Converting Lead → Client Profile
          </span>
        ) : null}
      </div>

      {/* Section 1: Quotation & Contract Terms */}
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormInput
            control={form.control}
            name="quotationNumber"
            label="Quotation #"
            required
          />
          <FormInput
            control={form.control}
            name="contractTitle"
            label="Project / Contract Title"
            required
            className="sm:col-span-2"
          />
        </div>

        <FormTextarea
          control={form.control}
          name="serviceDetails"
          label="Project / Service Scope Details"
          rows={2}
          maxLength={500}
          required
        />

        {/* Quotation Line Items */}
        <div className="space-y-2 rounded-xl border border-border bg-card p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Quotation Breakdown
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                syncLineItemsTotal([
                  ...lineItems,
                  {
                    id: `LI-${Date.now()}`,
                    description: "Additional Service / Module",
                    quantity: 1,
                    unitPriceInr: 15000,
                    totalInr: 15000,
                  },
                ])
              }
              className="h-7 gap-1 px-2 text-xs"
            >
              <Plus className="size-3" />
              <span>Add Item</span>
            </Button>
          </div>

          <div className="space-y-2">
            {lineItems.map((item, idx) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
              >
                <Input
                  value={item.description}
                  onChange={(e) =>
                    syncLineItemsTotal(
                      lineItems.map((li, i) =>
                        i === idx ? { ...li, description: e.target.value } : li,
                      ),
                    )
                  }
                  placeholder="Service item description"
                  className="h-8 text-xs sm:col-span-6"
                />
                <Input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) => {
                    const q = Math.max(1, Number(e.target.value) || 1);
                    syncLineItemsTotal(
                      lineItems.map((li, i) =>
                        i === idx
                          ? {
                              ...li,
                              quantity: q,
                              totalInr: Math.round(q * li.unitPriceInr),
                            }
                          : li,
                      ),
                    );
                  }}
                  className="h-8 text-xs tabular-nums sm:col-span-2"
                />
                <Input
                  type="number"
                  min={0}
                  value={item.unitPriceInr}
                  onChange={(e) => {
                    const price = Math.max(0, Number(e.target.value) || 0);
                    syncLineItemsTotal(
                      lineItems.map((li, i) =>
                        i === idx
                          ? {
                              ...li,
                              unitPriceInr: price,
                              totalInr: Math.round(li.quantity * price),
                            }
                          : li,
                      ),
                    );
                  }}
                  className="h-8 text-xs tabular-nums sm:col-span-3"
                />
                <div className="flex justify-end sm:col-span-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={lineItems.length <= 1}
                    onClick={() =>
                      syncLineItemsTotal(lineItems.filter((_, i) => i !== idx))
                    }
                    className="size-7 text-muted-foreground hover:text-danger"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <FormInput
            control={form.control}
            name="totalQuotationAmountInr"
            label="Total Quotation (INR)"
            type="number"
            min={1}
            required
          />
          <FormDatePicker
            control={form.control}
            name="startDate"
            label="Agreement Start"
            required
          />
          <FormDatePicker
            control={form.control}
            name="endDate"
            label="Agreement End"
            required
          />
          <FormInput
            control={form.control}
            name="paymentTerms"
            label="Payment Terms"
            required
          />
        </div>
      </div>

      {/* Section 2: Flexible Payment Schedule (Option A / B / C) */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-3.5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-60 flex-1">
            <FormSelect
              control={form.control}
              name="paymentPlanType"
              label="Payment Schedule Option"
              options={PLAN_OPTIONS}
              required
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PAYMENT_PLAN_TYPES.map((p) => (
              <Button
                key={p}
                type="button"
                size="sm"
                variant={watchedPlan === p ? "default" : "outline"}
                onClick={() => handlePlanChange(p)}
                className="h-8 text-xs"
              >
                {p === "IMMEDIATE_FULL"
                  ? "Option A: Full"
                  : p === "MONTHLY_INSTALLMENT"
                    ? "Option B: Monthly"
                    : "Option C: Custom"}
              </Button>
            ))}
          </div>
        </div>

        {watchedPlan === "IMMEDIATE_FULL" ? (
          <div className="grid gap-3 rounded-lg border border-border/80 bg-surface-subtle/50 p-3 sm:grid-cols-3">
            <FormCheckbox
              control={form.control}
              name="immediatePaid"
              label="Mark Paid Immediately & Issue Receipt"
            />
            {watchedImmediatePaid ? (
              <>
                <FormSelect
                  control={form.control}
                  name="immediatePaymentMethod"
                  label="Payment Method"
                  options={PAYMENT_METHOD_OPTIONS}
                />
                <FormInput
                  control={form.control}
                  name="immediateReferenceNo"
                  label="Transaction Ref / UTR"
                  placeholder="Optional reference"
                />
              </>
            ) : null}
          </div>
        ) : null}

        {watchedPlan === "MONTHLY_INSTALLMENT" ? (
          <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border/80 bg-surface-subtle/50 p-3">
            <div className="w-40">
              <FormInput
                control={form.control}
                name="installmentMonths"
                label="Number of Months"
                type="number"
                min={1}
                max={36}
                required
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                regenerateSchedule(
                  "MONTHLY_INSTALLMENT",
                  numericTotal,
                  Number.parseInt(watchedMonthsStr, 10) || 3,
                  watchedStartDate || todayStr,
                )
              }
              className="h-9 bg-surface text-xs"
            >
              Generate {Number.parseInt(watchedMonthsStr, 10) || 3} Monthly
              Installments
            </Button>
          </div>
        ) : null}

        <ScheduleStagesEditor
          stages={stages}
          targetTotalInr={numericTotal}
          onChange={(next) => {
            setScheduleError(null);
            setStages(next);
          }}
          allowAddRemove={watchedPlan !== "IMMEDIATE_FULL"}
        />

        {scheduleError ? (
          <p className="text-xs font-medium text-danger">{scheduleError}</p>
        ) : null}
      </div>

      {/* Section 3: Yearly Renewal & Expiry Settings */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FormCheckbox
            control={form.control}
            name="autoRenewalEnabled"
            label="Enable Yearly Renewal & Expiry Alerts (30d, 15d, 7d, Due, Overdue)"
          />
        </div>

        {watchedAutoRenewal ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <FormInput
              control={form.control}
              name="yearlyRenewalAmountInr"
              label="Yearly Renewal Amount (INR)"
              type="number"
              min={0}
            />
            <FormDatePicker
              control={form.control}
              name="nextRenewalDate"
              label="Next Renewal / Expiry Date"
            />
          </div>
        ) : null}

        {showArchivePreviousOption ? (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={archivePrev}
              onChange={(e) => setArchivePrev(e.target.checked)}
              className="size-4 rounded border-input accent-primary"
            />
            <span>
              Archive previous active contract to Historical Contracts
              (uncheck to keep both active)
            </span>
          </label>
        ) : null}

        <FormTextarea
          control={form.control}
          name="notes"
          label="Contract Notes"
          placeholder="Optional terms, milestone remarks, or SLA notes..."
          rows={2}
          maxLength={500}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        {secondarySubmitLabel ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleSubmitForm(true)()}
          >
            {secondarySubmitLabel}
          </Button>
        ) : null}
        <Button type="submit">{submitLabel}</Button>
      </DialogFooter>
    </form>
  );
}

export function ContractConversionDialog({
  open,
  onOpenChange,
  title,
  lead,
  existingClient,
  defaultQuotationNumber,
  showArchivePreviousOption = false,
  submitLabel,
  secondarySubmitLabel,
  onSubmit,
}: ContractConversionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Configure client quotation, agreement dates, flexible payment
            schedule, and yearly renewal tracking.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <ContractConversionFormBody
            key={`${existingClient?.id ?? lead?.id ?? "new"}-${defaultQuotationNumber}`}
            lead={lead}
            existingClient={existingClient}
            defaultQuotationNumber={defaultQuotationNumber}
            showArchivePreviousOption={showArchivePreviousOption}
            submitLabel={submitLabel}
            secondarySubmitLabel={secondarySubmitLabel}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
