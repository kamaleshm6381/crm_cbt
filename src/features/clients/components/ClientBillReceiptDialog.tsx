"use client";

import { Building2, Download, Printer } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/formatters";
import type { StatusTone } from "@/types";
import type {
  BillPaymentStatus,
  ClientBillRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import {
  formatInrAmount,
  INVOICE_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "../utils/client.utils";

const STATUS_TONE: Record<BillPaymentStatus, StatusTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export interface ClientBillReceiptDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly client: ClientRecord | null;
  readonly bill: ClientBillRecord | null;
  readonly payment?: ClientPaymentRecord | null;
  readonly billPayments?: readonly ClientPaymentRecord[];
}

export function ClientBillReceiptDialog({
  open,
  onOpenChange,
  client,
  bill,
  payment = null,
  billPayments = [],
}: ClientBillReceiptDialogProps) {
  if (!bill || !client) {
    return null;
  }

  const triggerPrintPdf = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const invoiceTypeLabel = payment
    ? "Payment Receipt & Statement"
    : INVOICE_TYPE_LABELS[bill.invoiceType] ?? "Tax Invoice";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle>
              {payment
                ? `Payment Receipt · ${payment.receiptNumber}`
                : `${invoiceTypeLabel} · ${bill.invoiceNumber}`}
            </DialogTitle>
            <StatusBadge tone={STATUS_TONE[bill.status]} size="sm" dot>
              {bill.status}
            </StatusBadge>
          </div>
          <DialogDescription className="sr-only">
            Preview, print, or save as PDF for client invoice and payment
            receipt.
          </DialogDescription>
        </DialogHeader>

        <div
          id="crm-printable-invoice"
          className="space-y-5 rounded-xl border border-border bg-white p-6 text-xs text-slate-900 shadow-xs"
        >
          {/* Company Header + Logo */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <Building2 className="size-4" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold tracking-tight text-slate-900">
                    CODE BAZA CRM
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Enterprise SaaS & Client Financial Operations
                  </p>
                </div>
              </div>
              <p className="pt-1 text-[11px] text-slate-600">
                Bengaluru, KA · billing@codebazacrm.com
              </p>
            </div>

            <div className="space-y-0.5 text-right tabular-nums">
              <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-blue-700 uppercase">
                {invoiceTypeLabel}
              </span>
              <p className="pt-1 font-mono text-sm font-bold text-slate-900">
                {bill.invoiceNumber}
              </p>
              {payment ? (
                <p className="font-mono text-[11px] text-slate-600">
                  Receipt: {payment.receiptNumber}
                </p>
              ) : null}
              <p className="text-[11px] text-slate-500">
                Status: <strong className="text-slate-900">{bill.status}</strong>
              </p>
            </div>
          </div>

          {/* Client & Invoice Dates */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-0.5 rounded-lg bg-slate-50 p-3">
              <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Billed To
              </p>
              <p className="text-sm font-semibold text-slate-900">
                {client.businessName}
              </p>
              <p className="text-slate-700">
                Attn: {client.contactPerson} · {client.phone}
              </p>
              {client.fullAddress || client.locationLabel ? (
                <p className="text-[11px] text-slate-500">
                  {client.fullAddress || client.locationLabel}
                </p>
              ) : null}
              <p className="font-mono text-[10px] text-slate-500">
                Client ID: {client.id}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-lg bg-slate-50 p-3">
              <div>
                <p className="text-[10px] text-slate-500 uppercase">
                  Invoice Date
                </p>
                <p className="font-semibold text-slate-900 tabular-nums">
                  {formatDate(bill.billDate, "MMM d, yyyy")}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase">
                  Due Date
                </p>
                <p className="font-semibold text-slate-900 tabular-nums">
                  {formatDate(bill.dueDate, "MMM d, yyyy")}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase">
                  Billing Cycle
                </p>
                <p className="font-medium text-slate-800">
                  {bill.billingCycle === "YEARLY" ? "Yearly" : "Monthly"}
                </p>
              </div>
              {payment ? (
                <div>
                  <p className="text-[10px] text-slate-500 uppercase">
                    Next Due Date
                  </p>
                  <p className="font-semibold text-blue-700 tabular-nums">
                    {formatDate(payment.nextDueDate, "MMM d, yyyy")}
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Service & Quotation Summary */}
          <div className="space-y-1.5 rounded-lg border border-slate-200 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-slate-900">{bill.title}</p>
              {bill.isPreservedHistorical ? (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                  Preserved Historical Invoice
                </span>
              ) : null}
            </div>
            <p className="text-slate-600">{bill.serviceDescription}</p>
            <p className="text-[11px] text-slate-500">
              Payment Terms: <span className="text-slate-800">{bill.paymentTerms}</span>
            </p>
          </div>

          {/* Financial Breakdown */}
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Total Quotation Amount</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatInrAmount(bill.quotationTotalInr || bill.amountInr)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Current Invoice Amount</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatInrAmount(bill.amountInr)}
              </span>
            </div>
            {bill.previouslyPaidInr > 0 ? (
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  Previously Paid (Earlier Stages)
                </span>
                <span className="font-medium text-slate-700 tabular-nums">
                  {formatInrAmount(bill.previouslyPaidInr)}
                </span>
              </div>
            ) : null}
            {payment ? (
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  Current Payment ({PAYMENT_METHOD_LABELS[payment.paymentMethod]} ·{" "}
                  {formatDate(payment.paymentDate, "MMM d, yyyy")})
                </span>
                <span className="font-semibold text-emerald-700 tabular-nums">
                  {formatInrAmount(payment.paidAmountInr)}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Paid on This Invoice</span>
              <span className="font-semibold text-emerald-700 tabular-nums">
                {formatInrAmount(bill.paidAmountInr)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm">
              <span className="font-bold text-slate-900">Remaining Balance</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {formatInrAmount(bill.balanceInr)}
              </span>
            </div>
          </div>

          {payment?.referenceNo ? (
            <p className="text-[11px] text-slate-600">
              Transaction Reference:{" "}
              <span className="font-mono font-semibold text-slate-900">
                {payment.referenceNo}
              </span>
            </p>
          ) : null}

          {billPayments.length > 0 ? (
            <div className="space-y-1.5 border-t border-slate-200 pt-3">
              <p className="font-semibold text-slate-900">
                Linked Payment Transactions
              </p>
              <div className="space-y-1">
                {billPayments.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span className="text-slate-600 tabular-nums">
                      {item.receiptNumber} ·{" "}
                      {formatDate(item.paymentDate, "MMM d, yyyy")} ·{" "}
                      {PAYMENT_METHOD_LABELS[item.paymentMethod]}
                      {item.referenceNo ? ` · Ref ${item.referenceNo}` : ""}
                    </span>
                    <span className="font-medium text-slate-900 tabular-nums">
                      {formatInrAmount(item.paidAmountInr)} (Bal{" "}
                      {formatInrAmount(item.balanceAfterInr)})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={triggerPrintPdf}
            className="gap-1.5"
          >
            <Printer className="size-3.5" />
            <span>Print Invoice</span>
          </Button>
          <Button
            type="button"
            onClick={triggerPrintPdf}
            className="gap-1.5"
          >
            <Download className="size-3.5" />
            <span>Download PDF</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
