"use client";

import {
  CreditCard,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
} from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDate } from "@/lib/formatters";
import type { StatusTone } from "@/types";
import type {
  BillPaymentStatus,
  ClientBillRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import { formatInrAmount, PAYMENT_METHOD_LABELS } from "../utils/client.utils";

const STATUS_TONE: Record<BillPaymentStatus, StatusTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export interface ClientDetailsDrawerProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly client: ClientRecord | null;
  readonly bills: readonly ClientBillRecord[];
  readonly payments: readonly ClientPaymentRecord[];
  readonly onRecordPayment: (
    client: ClientRecord,
    bill?: ClientBillRecord,
  ) => void;
  readonly onEditBilling: (client: ClientRecord) => void;
  readonly onCreateBill: (client: ClientRecord) => void;
  readonly onViewBill: (
    bill: ClientBillRecord,
    payment?: ClientPaymentRecord | null,
  ) => void;
}

export function ClientDetailsDrawer({
  open,
  onOpenChange,
  client,
  bills,
  payments,
  onRecordPayment,
  onEditBilling,
  onCreateBill,
  onViewBill,
}: ClientDetailsDrawerProps) {
  if (!client) {
    return null;
  }

  const clientBills = bills.filter((b) => b.clientId === client.id);
  const clientPayments = payments.filter((p) => p.clientId === client.id);
  const totalBilled = clientBills.reduce((s, b) => s + b.amountInr, 0);
  const totalPaid = clientBills.reduce((s, b) => s + b.paidAmountInr, 0);
  const totalBalance = clientBills.reduce((s, b) => s + b.balanceInr, 0);
  const hasOpenBills = clientBills.some((b) => b.balanceInr > 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
      >
        <SheetHeader className="border-b border-border bg-background/60 px-6 py-5 pr-12">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-muted-foreground">
              {client.id}
            </span>
            <StatusBadge
              tone={client.billingCycle === "YEARLY" ? "default" : "info"}
              size="sm"
            >
              {client.billingCycle === "YEARLY" ? "Yearly" : "Monthly"}
            </StatusBadge>
            <StatusBadge tone={STATUS_TONE[client.paymentStatus]} size="sm" dot>
              {client.paymentStatus}
            </StatusBadge>
          </div>
          <SheetTitle className="mt-1 font-heading text-xl font-semibold text-foreground">
            {client.businessName}
          </SheetTitle>
          <SheetDescription className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{client.contactPerson}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Phone className="size-3" />
              {client.phone}
            </span>
          </SheetDescription>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {hasOpenBills ? (
              <Button
                type="button"
                size="sm"
                onClick={() => onRecordPayment(client)}
                className="h-8 gap-1.5"
              >
                <CreditCard className="size-3.5" />
                <span>Record Payment</span>
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onCreateBill(client)}
              className="h-8 gap-1.5 bg-surface"
            >
              <Plus className="size-3.5" />
              <span>New Bill</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onEditBilling(client)}
              className="h-8 gap-1.5 bg-surface"
            >
              <Pencil className="size-3.5" />
              <span>Edit Plan</span>
            </Button>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-subtle/50 p-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] text-muted-foreground">Total Billed</p>
              <p className="text-sm font-semibold text-foreground tabular-nums">
                {formatInrAmount(totalBilled)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Total Paid</p>
              <p className="text-sm font-semibold text-success tabular-nums">
                {formatInrAmount(totalPaid)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Balance</p>
              <p className="text-sm font-semibold text-warning tabular-nums">
                {formatInrAmount(totalBalance)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Next Due</p>
              <p className="text-sm font-semibold text-foreground tabular-nums">
                {formatDate(client.nextDueDate, "MMM d, yyyy")}
              </p>
            </div>
          </div>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Generated Bills ({clientBills.length})
              </h3>
            </div>

            {clientBills.length === 0 ? (
              <p className="text-xs text-muted-foreground">No bills yet.</p>
            ) : (
              <div className="space-y-2">
                {clientBills.map((bill) => (
                  <div
                    key={bill.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-foreground">
                          {bill.invoiceNumber}
                        </span>
                        <StatusBadge
                          tone={STATUS_TONE[bill.status]}
                          size="sm"
                          dot
                        >
                          {bill.status}
                        </StatusBadge>
                      </div>
                      <p className="text-muted-foreground tabular-nums">
                        Total {formatInrAmount(bill.amountInr)} · Paid{" "}
                        {formatInrAmount(bill.paidAmountInr)} · Bal{" "}
                        <span className="font-medium text-foreground">
                          {formatInrAmount(bill.balanceInr)}
                        </span>
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Due {formatDate(bill.dueDate, "MMM d, yyyy")}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {bill.balanceInr > 0 ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => onRecordPayment(client, bill)}
                          className="h-7 px-2.5 text-xs"
                        >
                          Pay
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onViewBill(bill, null)}
                        className="h-7 gap-1 px-2.5 text-xs"
                      >
                        <Printer className="size-3" />
                        <span>Bill</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Payment History ({clientPayments.length})
            </h3>

            {clientPayments.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No payments recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {clientPayments.map((pay) => {
                  const linkedBill =
                    clientBills.find((b) => b.id === pay.generatedBillId) ??
                    clientBills.find((b) => b.id === pay.billId) ??
                    null;

                  return (
                    <div
                      key={pay.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-foreground">
                            {pay.receiptNumber}
                          </span>
                          <StatusBadge tone="success" size="sm">
                            {PAYMENT_METHOD_LABELS[pay.paymentMethod]}
                          </StatusBadge>
                        </div>
                        <p className="text-foreground tabular-nums">
                          Paid{" "}
                          <span className="font-semibold text-success">
                            {formatInrAmount(pay.paidAmountInr)}
                          </span>{" "}
                          · Balance{" "}
                          <span className="font-medium">
                            {formatInrAmount(pay.balanceAfterInr)}
                          </span>
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {formatDate(pay.paymentDate, "MMM d, yyyy")} · Next
                          Bill {pay.generatedInvoiceNumber} (Due{" "}
                          {formatDate(pay.nextDueDate, "MMM d, yyyy")})
                        </p>
                      </div>

                      {linkedBill ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onViewBill(linkedBill, pay)}
                          className="h-7 gap-1 px-2.5 text-xs"
                        >
                          <Receipt className="size-3" />
                          <span>Bill</span>
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
