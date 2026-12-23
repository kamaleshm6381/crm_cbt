"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormInput, FormTextarea } from "@/components/forms";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  contractAdjustmentSchema,
  type ContractAdjustmentFormValues,
} from "../schemas/client.schema";
import type { ClientContractRecord } from "../types/client.types";
import { formatInrAmount } from "../utils/client.utils";

export interface ContractAdjustmentDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly contract: ClientContractRecord | null;
  readonly onSubmit: (
    contractId: string,
    values: ContractAdjustmentFormValues,
  ) => { readonly ok: boolean; readonly error?: string };
}

function AdjustmentFormBody({
  contract,
  onClose,
  onSubmit,
}: {
  readonly contract: ClientContractRecord;
  readonly onClose: () => void;
  readonly onSubmit: ContractAdjustmentDialogProps["onSubmit"];
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<ContractAdjustmentFormValues>({
    resolver: zodResolver(contractAdjustmentSchema),
    defaultValues: {
      adjustmentAmountInr: "",
      reason: "",
    },
  });

  const handleSubmit = form.handleSubmit((values) => {
    const res = onSubmit(contract.id, values);
    if (!res.ok) {
      setServerError(res.error ?? "Unable to apply adjustment.");
      return;
    }
    onClose();
  });

  const currentTotal =
    contract.totalQuotationAmountInr + contract.authorizedAdjustmentInr;

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs">
        <p className="font-semibold text-foreground">
          {contract.quotationNumber} · {contract.title}
        </p>
        <p className="text-muted-foreground">
          Current Agreed Total: {formatInrAmount(currentTotal)}
        </p>
      </div>

      <FormInput
        control={form.control}
        name="adjustmentAmountInr"
        label="Adjustment Amount (INR, positive to add / negative to discount)"
        type="number"
        placeholder="e.g. 25000"
        required
      />

      <FormTextarea
        control={form.control}
        name="reason"
        label="Authorization Reason *"
        placeholder="e.g. Approved additional CRM customization scope"
        rows={2}
        maxLength={240}
        required
      />

      {serverError ? (
        <p className="text-xs font-medium text-danger">{serverError}</p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Apply Authorized Adjustment</Button>
      </DialogFooter>
    </form>
  );
}

export function ContractAdjustmentDialog({
  open,
  onOpenChange,
  contract,
  onSubmit,
}: ContractAdjustmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Authorized Contract Adjustment</DialogTitle>
          <DialogDescription className="sr-only">
            Add an authorized scope increase or adjustment to the contract
            quotation amount.
          </DialogDescription>
        </DialogHeader>

        {open && contract ? (
          <AdjustmentFormBody
            key={contract.id}
            contract={contract}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
