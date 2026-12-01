"use client";

import { useMemo } from "react";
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
import { getLocalDateInputValue } from "@/features/leads/utils/lead-helpers";
import type { SelectOption } from "@/types";
import {
  recordPaymentSchema,
  type RecordPaymentFormValues,
} from "../schemas/client.schema";
import {
  CLIENT_PAYMENT_METHODS,
  type ClientBillRecord,
  type ClientRecord,
} from "../types/client.types";
import { formatInrAmount, PAYMENT_METHOD_LABELS } from "../utils/client.utils";

const PAYMENT_METHOD_OPTIONS: readonly SelectOption[] =
  CLIENT_PAYMENT_METHODS.map((method) => ({
    value: method,
    label: PAYMENT_METHOD_LABELS[method],
  }));

export interface RecordPaymentDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly client: ClientRecord | null;
  readonly openBills: readonly ClientBillRecord[];
  readonly initialBillId?: string;
  readonly onSubmit: (
    clientId: string,
    values: RecordPaymentFormValues,
  ) => void;
}

function RecordPaymentFormContent({
  client,
  openBills,
  initialBillId,
  onClose,
  onSubmit,
}: {
  readonly client: ClientRecord;
  readonly openBills: readonly ClientBillRecord[];
  readonly initialBillId?: string;
  readonly onClose: () => void;
  readonly onSubmit: (values: RecordPaymentFormValues) => void;
}) {
  const todayStr = getLocalDateInputValue();
  const defaultBill =
    openBills.find((b) => b.id === initialBillId) ?? openBills[0];

  const billOptions = useMemo<readonly SelectOption[]>(
    () =>
      openBills.map((bill) => ({
        value: bill.id,
        label: `${bill.invoiceNumber} · Bal ${formatInrAmount(bill.balanceInr)} (Due ${bill.dueDate})`,
      })),
    [openBills],
  );

  const form = useForm<RecordPaymentFormValues>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      billId: defaultBill?.id ?? "",
      paidAmountInr: defaultBill ? String(defaultBill.balanceInr) : "",
      paymentDate: todayStr,
      dueDate: defaultBill?.dueDate ?? client.nextDueDate,
      paymentMethod: "UPI",
      referenceNo: "",
      notes: "",
    },
  });

  const watchedBillId = useWatch({ control: form.control, name: "billId" });
  const watchedPaid = useWatch({ control: form.control, name: "paidAmountInr" });

  const activeBill =
    openBills.find((b) => b.id === watchedBillId) ?? defaultBill;

  const currentBalance = activeBill?.balanceInr ?? 0;
  const parsedPaid = Number(watchedPaid);
  const safePaid =
    Number.isFinite(parsedPaid) && parsedPaid > 0
      ? Math.min(currentBalance, Math.round(parsedPaid))
      : 0;
  const remainingAfter = Math.max(0, currentBalance - safePaid);

  const handleSubmit = form.handleSubmit((values) => {
    const amount = Math.round(Number(values.paidAmountInr));
    if (activeBill && amount > activeBill.balanceInr) {
      form.setError("paidAmountInr", {
        type: "manual",
        message: `Amount cannot exceed balance (${formatInrAmount(activeBill.balanceInr)})`,
      });
      return;
    }
    onSubmit(values);
    onClose();
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <span className="font-medium text-foreground">{client.businessName}</span>
        <span className="text-muted-foreground tabular-nums">{client.phone}</span>
      </div>

      {activeBill ? (
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-card p-3 text-xs sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Bill Total</p>
            <p className="font-semibold text-foreground tabular-nums">
              {formatInrAmount(activeBill.amountInr)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Already Paid</p>
            <p className="font-semibold text-success tabular-nums">
              {formatInrAmount(activeBill.paidAmountInr)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Current Balance</p>
            <p className="font-semibold text-warning tabular-nums">
              {formatInrAmount(currentBalance)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Balance After</p>
            <p className="font-semibold text-primary tabular-nums">
              {formatInrAmount(remainingAfter)}
            </p>
          </div>
        </div>
      ) : null}

      <FormSelect
        control={form.control}
        name="billId"
        label="Select Bill"
        options={billOptions}
        required
      />

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormInput
          control={form.control}
          name="paidAmountInr"
          label="Payment Amount (INR)"
          type="number"
          min={1}
          max={currentBalance || undefined}
          rightLabel={
            currentBalance > 0 ? (
              <span className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    form.setValue(
                      "paidAmountInr",
                      String(Math.max(1, Math.round(currentBalance / 2))),
                      { shouldValidate: true },
                    )
                  }
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  50%
                </button>
                <button
                  type="button"
                  onClick={() =>
                    form.setValue("paidAmountInr", String(currentBalance), {
                      shouldValidate: true,
                    })
                  }
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Full
                </button>
              </span>
            ) : undefined
          }
          required
        />

        <FormSelect
          control={form.control}
          name="paymentMethod"
          label="Payment Method"
          options={PAYMENT_METHOD_OPTIONS}
          required
        />

        <FormDatePicker
          control={form.control}
          name="paymentDate"
          label="Payment Date"
          required
        />

        <FormDatePicker
          control={form.control}
          name="dueDate"
          label={
            remainingAfter > 0
              ? "Balance Due Date"
              : "Current Bill Due Date"
          }
          required
        />

        <FormInput
          control={form.control}
          name="referenceNo"
          label="Transaction / Ref ID"
          placeholder="Optional UTR / cheque / ref"
          className="sm:col-span-2"
        />
      </div>

      <FormTextarea
        control={form.control}
        name="notes"
        label="Payment Notes"
        placeholder="Optional payment note..."
        rows={2}
        maxLength={400}
        showCount
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          {remainingAfter > 0
            ? "Record Partial Payment & Generate Bill"
            : "Record Full Payment & Generate Next Bill"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RecordPaymentDialog({
  open,
  onOpenChange,
  client,
  openBills,
  initialBillId,
  onSubmit,
}: RecordPaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
          <DialogDescription className="sr-only">
            Record a full or partial payment and generate an updated bill with due date and balance.
          </DialogDescription>
        </DialogHeader>

        {open && client && openBills.length > 0 ? (
          <RecordPaymentFormContent
            key={`${client.id}-${initialBillId ?? openBills[0]?.id ?? "pay"}`}
            client={client}
            openBills={openBills}
            initialBillId={initialBillId}
            onClose={() => onOpenChange(false)}
            onSubmit={(values) => onSubmit(client.id, values)}
          />
        ) : null}

        {open && client && openBills.length === 0 ? (
          <div className="space-y-4 py-2 text-sm text-muted-foreground">
            <p>All bills for {client.businessName} are already paid.</p>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
