"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  History,
  Layers,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import { useClientConversionStore } from "../stores/client-conversion-store";
import type {
  BillPaymentStatus,
  ClientBillRecord,
  ClientContractRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import {
  formatInrAmount,
  INVOICE_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_PLAN_LABELS,
} from "../utils/client.utils";
import { ClientBillReceiptDialog } from "./ClientBillReceiptDialog";
import { CompleteRenewalDialog } from "./CompleteRenewalDialog";
import { ContractAdjustmentDialog } from "./ContractAdjustmentDialog";
import { EditPaymentDialog } from "./EditPaymentDialog";
import { RecordPaymentDialog } from "./RecordPaymentDialog";
import { ReviseScheduleDialog } from "./ReviseScheduleDialog";

export type ClientProfileTabId =
  | "overview"
  | "quotation"
  | "schedule"
  | "payments"
  | "invoices"
  | "renewals"
  | "activity";

const STATUS_TONE: Record<BillPaymentStatus, StatusTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

const TABS: ReadonlyArray<{
  readonly id: ClientProfileTabId;
  readonly label: string;
}> = [
  { id: "overview", label: "Overview" },
  { id: "quotation", label: "Quotation" },
  { id: "schedule", label: "Payment Schedule" },
  { id: "payments", label: "Payments" },
  { id: "invoices", label: "Invoices" },
  { id: "renewals", label: "Renewals" },
  { id: "activity", label: "Activity Timeline" },
];

export interface ClientProfileTabsProps {
  readonly client: ClientRecord;
  readonly defaultTab?: ClientProfileTabId;
}

export function ClientProfileTabs({
  client,
  defaultTab = "overview",
}: ClientProfileTabsProps) {
  const openNewContractSetup = useClientConversionStore(
    (s) => s.openNewContractSetup,
  );
  const {
    contracts,
    stages,
    bills,
    payments,
    renewals,
    activityLogs,
    todayStr,
    getClientOverview,
    recordPayment,
    editPayment,
    markBillPaid,
    reviseContractSchedule,
    applyContractAdjustment,
    toggleAutoRenewal,
    completeRenewal,
  } = useClientsManagement();

  const [activeTab, setActiveTab] = useState<ClientProfileTabId>(defaultTab);
  const [payState, setPayState] = useState<{ readonly billId?: string } | null>(
    null,
  );
  const [editingPayment, setEditingPayment] =
    useState<ClientPaymentRecord | null>(null);
  const [receiptState, setReceiptState] = useState<{
    readonly bill: ClientBillRecord;
    readonly payment: ClientPaymentRecord | null;
  } | null>(null);
  const [reviseContract, setReviseContract] =
    useState<ClientContractRecord | null>(null);
  const [adjustContract, setAdjustContract] =
    useState<ClientContractRecord | null>(null);
  const [renewalModalOpen, setRenewalModalOpen] = useState(false);
  const [confirmMarkPaidBill, setConfirmMarkPaidBill] =
    useState<ClientBillRecord | null>(null);

  const overview = useMemo(
    () => getClientOverview(client.id),
    [client.id, getClientOverview],
  );

  const clientContracts = useMemo(
    () => contracts.filter((c) => c.clientId === client.id),
    [client.id, contracts],
  );
  const activeContracts = useMemo(
    () => clientContracts.filter((c) => c.status !== "HISTORICAL"),
    [clientContracts],
  );
  const historicalContracts = useMemo(
    () => clientContracts.filter((c) => c.status === "HISTORICAL"),
    [clientContracts],
  );
  const clientStages = useMemo(
    () =>
      stages
        .filter((s) => s.clientId === client.id)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [client.id, stages],
  );
  const clientBills = useMemo(
    () => bills.filter((b) => b.clientId === client.id),
    [bills, client.id],
  );
  const openBills = useMemo(
    () =>
      clientBills.filter((b) => !b.isPreservedHistorical && b.balanceInr > 0),
    [clientBills],
  );
  const clientPayments = useMemo(
    () => payments.filter((p) => p.clientId === client.id),
    [client.id, payments],
  );
  const clientRenewals = useMemo(
    () =>
      renewals
        .filter((r) => r.clientId === client.id)
        .sort((a, b) => b.cycleNumber - a.cycleNumber),
    [client.id, renewals],
  );
  const clientActivities = useMemo(
    () => activityLogs.filter((a) => a.clientId === client.id),
    [activityLogs, client.id],
  );

  const primaryContract = activeContracts[0] ?? clientContracts[0] ?? null;

  return (
    <div className="space-y-5">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {openBills.length > 0 ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setPayState({ billId: openBills[0]?.id })}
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
          onClick={() => openNewContractSetup(client.id)}
          className="h-8 gap-1.5 bg-surface"
        >
          <Plus className="size-3.5" />
          <span>New Quotation / Service</span>
        </Button>
        {primaryContract ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setReviseContract(primaryContract)}
            className="h-8 gap-1.5 bg-surface"
          >
            <SlidersHorizontal className="size-3.5" />
            <span>Modify Schedule</span>
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setRenewalModalOpen(true)}
          className="h-8 gap-1.5 bg-surface"
        >
          <RefreshCw className="size-3.5" />
          <span>Process Renewal</span>
        </Button>
      </div>

      {/* 7-Tab Navigation */}
      <div
        role="tablist"
        aria-label="Client profile tabs"
        className="flex flex-wrap items-center gap-1.5 border-b border-border pb-2.5"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                selected
                  ? "border-primary/30 bg-primary/10 text-primary shadow-xs"
                  : "border-transparent text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && overview ? (
        <div className="space-y-5">
          {/* Individual Financial Overview */}
          <ResponsiveGrid columns={4} gap="md">
            <StatCard
              label="Total Quotation"
              value={formatInrAmount(overview.effectiveContractTotalInr)}
              icon={<FileText className="size-5" />}
              tone="primary"
              trend={
                overview.totalAuthorizedAdjustmentInr !== 0
                  ? {
                      value: `${overview.totalAuthorizedAdjustmentInr > 0 ? "+" : ""}${formatInrAmount(overview.totalAuthorizedAdjustmentInr)}`,
                      direction: "neutral",
                      label: "authorized adj.",
                    }
                  : undefined
              }
            />
            <StatCard
              label="Amount Paid"
              value={formatInrAmount(overview.totalPaidInr)}
              icon={<CheckCircle2 className="size-5" />}
              tone="success"
              trend={{
                value: `${overview.totalPaymentsCount} payment(s)`,
                direction: overview.totalPaymentsCount > 0 ? "up" : "neutral",
              }}
            />
            <StatCard
              label="Remaining Balance"
              value={formatInrAmount(overview.remainingBalanceInr)}
              icon={<CalendarClock className="size-5" />}
              tone={overview.remainingBalanceInr > 0 ? "warning" : "default"}
              trend={
                overview.nextPaymentDueDate
                  ? {
                      value: formatDate(
                        overview.nextPaymentDueDate,
                        "MMM d, yyyy",
                      ),
                      direction: "neutral",
                      label: "next due",
                    }
                  : undefined
              }
            />
            <StatCard
              label="Overdue Amount"
              value={formatInrAmount(overview.overdueAmountInr)}
              icon={<AlertTriangle className="size-5" />}
              tone={overview.overdueAmountInr > 0 ? "danger" : "default"}
              trend={{
                value: `${overview.overdueCount} overdue`,
                direction: overview.overdueAmountInr > 0 ? "down" : "neutral",
              }}
            />
          </ResponsiveGrid>

          {/* Dates & Next Due Strip */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-subtle/50 p-4 text-xs sm:grid-cols-4">
            <div>
              <p className="text-muted-foreground">Next Payment Due</p>
              <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                {overview.nextPaymentDueDate
                  ? `${formatDate(overview.nextPaymentDueDate, "MMM d, yyyy")} (${formatInrAmount(overview.nextPaymentAmountInr)})`
                  : "All Settled"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Contract Start</p>
              <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                {formatDate(overview.contractStartDate, "MMM d, yyyy")}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Contract End</p>
              <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                {formatDate(overview.contractEndDate, "MMM d, yyyy")}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Next Renewal Date</p>
              <p className="mt-0.5 font-semibold text-primary tabular-nums">
                {overview.nextRenewalDate
                  ? formatDate(overview.nextRenewalDate, "MMM d, yyyy")
                  : "Tracking Disabled"}
              </p>
            </div>
          </div>

          {/* Complete Transferred Lead Information */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h3 className="font-semibold text-foreground">
                Client & Transferred Lead Profile
              </h3>
              <span className="font-mono text-[11px] text-muted-foreground">
                Origin Lead: {client.leadId || "Manual"}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Primary Contact</p>
                <p className="font-medium text-foreground">
                  {client.contactPerson}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Phone</p>
                <p className="inline-flex items-center gap-1 font-medium text-foreground tabular-nums">
                  <Phone className="size-3" />
                  {client.phone}
                  {client.alternatePhone ? ` / ${client.alternatePhone}` : ""}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Category & Source</p>
                <p className="font-medium text-foreground">
                  {client.businessCategory} · {client.source}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-muted-foreground">Address & Location</p>
                <p className="inline-flex items-center gap-1 font-medium text-foreground">
                  <MapPin className="size-3 shrink-0" />
                  {client.fullAddress || client.locationLabel}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Payment Terms</p>
                <p className="font-medium text-foreground">
                  {client.paymentTerms}
                </p>
              </div>
            </div>

            {(client.websiteUrl ||
              client.googleMapsUrl ||
              client.instagramUrl) && (
              <div className="flex flex-wrap items-center gap-3 border-t border-border/70 pt-2.5">
                {client.websiteUrl ? (
                  <a
                    href={client.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <Globe className="size-3" /> Website
                  </a>
                ) : null}
                {client.instagramUrl ? (
                  <a
                    href={client.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <ExternalLink className="size-3" /> Instagram
                  </a>
                ) : null}
                {client.googleMapsUrl ? (
                  <a
                    href={client.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <MapPin className="size-3" /> Maps
                  </a>
                ) : null}
              </div>
            )}

            {client.notes ? (
              <div className="rounded-lg bg-surface-subtle/60 p-2.5 text-muted-foreground">
                {client.notes}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* TAB 2: QUOTATION & CONTRACTS */}
      {activeTab === "quotation" ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Active Contracts & Quotations ({activeContracts.length})
            </h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openNewContractSetup(client.id)}
              className="h-8 gap-1.5 text-xs"
            >
              <Plus className="size-3.5" />
              <span>Add Quotation / Service</span>
            </Button>
          </div>

          {activeContracts.map((contract) => {
            const effective =
              contract.totalQuotationAmountInr +
              contract.authorizedAdjustmentInr;
            return (
              <div
                key={contract.id}
                className="space-y-3 rounded-xl border border-border bg-card p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-primary">
                        {contract.quotationNumber}
                      </span>
                      <StatusBadge tone="success" size="sm">
                        {contract.status}
                      </StatusBadge>
                      <StatusBadge tone="info" size="sm">
                        {PAYMENT_PLAN_LABELS[contract.paymentPlanType]}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {contract.title}
                    </p>
                    <p className="text-muted-foreground">
                      {contract.serviceDetails}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-muted-foreground">Agreed Total</p>
                    <p className="font-heading text-base font-bold text-foreground tabular-nums">
                      {formatInrAmount(effective)}
                    </p>
                    {contract.authorizedAdjustmentInr !== 0 ? (
                      <p className="text-[11px] text-primary">
                        Incl.{" "}
                        {contract.authorizedAdjustmentInr > 0 ? "+" : ""}
                        {formatInrAmount(contract.authorizedAdjustmentInr)} adj.
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Line Items */}
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-subtle text-[11px] text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Description</th>
                        <th className="px-3 py-2 font-medium">Qty</th>
                        <th className="px-3 py-2 font-medium">Rate</th>
                        <th className="px-3 py-2 text-right font-medium">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {contract.lineItems.map((li) => (
                        <tr key={li.id}>
                          <td className="px-3 py-2 font-medium text-foreground">
                            {li.description}
                          </td>
                          <td className="px-3 py-2 tabular-nums">
                            {li.quantity}
                          </td>
                          <td className="px-3 py-2 tabular-nums">
                            {formatInrAmount(li.unitPriceInr)}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold tabular-nums">
                            {formatInrAmount(li.totalInr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-muted-foreground">
                    Terms: {contract.paymentTerms} · {contract.startDate} to{" "}
                    {contract.endDate}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setAdjustContract(contract)}
                      className="h-7 gap-1 px-2.5 text-xs"
                    >
                      <Edit3 className="size-3" />
                      <span>Authorized Adjustment</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setReviseContract(contract)}
                      className="h-7 gap-1 px-2.5 text-xs"
                    >
                      <SlidersHorizontal className="size-3" />
                      <span>Edit Schedule</span>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          {historicalContracts.length > 0 ? (
            <div className="space-y-2.5 pt-2">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Historical Contracts ({historicalContracts.length})
              </h3>
              {historicalContracts.map((hc) => (
                <div
                  key={hc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle/40 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {hc.quotationNumber} · {hc.title}
                    </p>
                    <p className="text-muted-foreground">
                      {hc.startDate} to {hc.endDate} · {hc.paymentTerms}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone="default" size="sm">
                      HISTORICAL
                    </StatusBadge>
                    <span className="font-semibold tabular-nums">
                      {formatInrAmount(
                        hc.totalQuotationAmountInr + hc.authorizedAdjustmentInr,
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 3: PAYMENT SCHEDULE */}
      {activeTab === "schedule" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Payment Schedule Stages ({clientStages.length})
            </h3>
            {primaryContract ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setReviseContract(primaryContract)}
                className="h-8 gap-1.5 text-xs"
              >
                <SlidersHorizontal className="size-3.5" />
                <span>Modify Schedule</span>
              </Button>
            ) : null}
          </div>

          {clientStages.length === 0 ? (
            <EmptyState
              compact
              icon={<Layers className="size-5" />}
              title="No payment schedule configured"
            />
          ) : (
            <div className="space-y-2">
              {clientStages.map((stage) => {
                const linkedBill = clientBills.find(
                  (b) => b.stageId === stage.id && !b.isPreservedHistorical,
                );
                return (
                  <div
                    key={stage.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                          #{stage.sequence}
                        </span>
                        <span className="font-semibold text-foreground">
                          {stage.title}
                        </span>
                        <StatusBadge
                          tone={STATUS_TONE[stage.status]}
                          size="sm"
                          dot
                        >
                          {stage.status}
                        </StatusBadge>
                      </div>
                      <p className="text-muted-foreground tabular-nums">
                        Amount {formatInrAmount(stage.amountInr)} · Paid{" "}
                        {formatInrAmount(stage.paidAmountInr)} · Balance{" "}
                        <span className="font-semibold text-foreground">
                          {formatInrAmount(stage.balanceInr)}
                        </span>
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Due {formatDate(stage.dueDate, "MMM d, yyyy")} ·{" "}
                        {INVOICE_TYPE_LABELS[stage.invoiceType]}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {linkedBill ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setReceiptState({ bill: linkedBill, payment: null })
                          }
                          className="h-7 gap-1 px-2.5 text-xs"
                        >
                          <Printer className="size-3" />
                          <span>Invoice</span>
                        </Button>
                      ) : null}
                      {stage.balanceInr > 0 && linkedBill ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            setPayState({ billId: linkedBill.id })
                          }
                          className="h-7 px-2.5 text-xs"
                        >
                          Pay
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 4: PAYMENTS */}
      {activeTab === "payments" ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Payment Transaction History ({clientPayments.length})
            </h3>
            {openBills.length > 0 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setPayState({ billId: openBills[0]?.id })}
                className="h-8 gap-1.5 text-xs"
              >
                <CreditCard className="size-3.5" />
                <span>Record Payment</span>
              </Button>
            ) : null}
          </div>

          {clientPayments.length === 0 ? (
            <EmptyState
              compact
              icon={<History className="size-5" />}
              title="No payment transactions yet"
            />
          ) : (
            <div className="space-y-2">
              {clientPayments.map((pay) => {
                const linkedBill =
                  clientBills.find((b) => b.id === pay.billId) ?? null;
                return (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-foreground">
                          {pay.id} · {pay.receiptNumber}
                        </span>
                        <StatusBadge
                          tone={STATUS_TONE[pay.status]}
                          size="sm"
                          dot
                        >
                          {pay.status}
                        </StatusBadge>
                        <StatusBadge tone="default" size="sm">
                          {PAYMENT_METHOD_LABELS[pay.paymentMethod]}
                        </StatusBadge>
                        {pay.isEdited ? (
                          <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] text-muted-foreground">
                            Edited
                          </span>
                        ) : null}
                      </div>
                      <p className="font-medium text-foreground">
                        {pay.description}
                      </p>
                      <p className="text-muted-foreground tabular-nums">
                        Paid{" "}
                        <span className="font-semibold text-success">
                          {formatInrAmount(pay.paidAmountInr)}
                        </span>{" "}
                        · Balance After{" "}
                        <span className="font-medium text-foreground">
                          {formatInrAmount(pay.balanceAfterInr)}
                        </span>{" "}
                        · Invoice {pay.generatedInvoiceNumber}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Paid {formatDate(pay.paymentDate, "MMM d, yyyy")} · Due{" "}
                        {formatDate(pay.dueDate, "MMM d, yyyy")}
                        {pay.referenceNo ? ` · Ref: ${pay.referenceNo}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingPayment(pay)}
                        className="h-7 gap-1 px-2.5 text-xs"
                      >
                        <Pencil className="size-3" />
                        <span>Edit</span>
                      </Button>
                      {linkedBill ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setReceiptState({ bill: linkedBill, payment: pay })
                          }
                          className="h-7 gap-1 px-2.5 text-xs"
                        >
                          <Receipt className="size-3" />
                          <span>Receipt</span>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 5: INVOICES */}
      {activeTab === "invoices" ? (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            All Generated Invoices ({clientBills.length})
          </h3>

          {clientBills.length === 0 ? (
            <EmptyState
              compact
              icon={<FileText className="size-5" />}
              title="No invoices generated yet"
            />
          ) : (
            <div className="space-y-2">
              {clientBills.map((bill) => (
                <div
                  key={bill.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3.5 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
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
                      <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {INVOICE_TYPE_LABELS[bill.invoiceType]}
                      </span>
                      {bill.isPreservedHistorical ? (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">
                          Preserved Before Schedule Edit
                        </span>
                      ) : null}
                    </div>
                    <p className="font-medium text-foreground">{bill.title}</p>
                    <p className="text-muted-foreground tabular-nums">
                      Amount {formatInrAmount(bill.amountInr)} · Paid{" "}
                      {formatInrAmount(bill.paidAmountInr)} · Balance{" "}
                      <span className="font-semibold text-foreground">
                        {formatInrAmount(bill.balanceInr)}
                      </span>{" "}
                      · Due {formatDate(bill.dueDate, "MMM d, yyyy")}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!bill.isPreservedHistorical && bill.balanceInr > 0 ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setPayState({ billId: bill.id })}
                          className="h-7 px-2.5 text-xs"
                        >
                          Pay
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmMarkPaidBill(bill)}
                          className="h-7 gap-1 px-2.5 text-xs"
                        >
                          <CheckCircle2 className="size-3" />
                          <span>Mark Paid</span>
                        </Button>
                      </>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setReceiptState({ bill, payment: null })
                      }
                      className="h-7 gap-1 px-2.5 text-xs"
                    >
                      <Printer className="size-3" />
                      <span>Preview / PDF</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 6: RENEWALS */}
      {activeTab === "renewals" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CalendarClock className="size-4 text-primary" />
                <p className="font-semibold text-foreground">
                  Yearly Renewal Tracking
                </p>
                <StatusBadge
                  tone={client.autoRenewalEnabled ? "success" : "default"}
                  size="sm"
                >
                  {client.autoRenewalEnabled ? "Active" : "Paused"}
                </StatusBadge>
              </div>
              <p className="text-muted-foreground tabular-nums">
                Expiry / Next Renewal:{" "}
                <strong className="text-foreground">
                  {formatDate(client.nextRenewalDate, "MMM d, yyyy")}
                </strong>{" "}
                · Renewal Amount:{" "}
                <strong className="text-foreground">
                  {formatInrAmount(client.yearlyRenewalAmountInr)}
                </strong>
              </p>
              <p className="text-[11px] text-muted-foreground">
                Alerts trigger at 30d, 15d, 7d before renewal, on due date, and
                after expiry.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  toggleAutoRenewal(client.id, !client.autoRenewalEnabled)
                }
                className="h-8 text-xs"
              >
                {client.autoRenewalEnabled
                  ? "Disable Auto-Renewal"
                  : "Enable Auto-Renewal"}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setRenewalModalOpen(true)}
                className="h-8 gap-1.5 text-xs"
              >
                <RefreshCw className="size-3.5" />
                <span>Renew Now</span>
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Renewal Cycles & History ({clientRenewals.length})
            </h3>
            {clientRenewals.length === 0 ? (
              <EmptyState
                compact
                icon={<RefreshCw className="size-5" />}
                title="No renewal cycles scheduled"
              />
            ) : (
              clientRenewals.map((ren) => (
                <div
                  key={ren.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3.5 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-foreground">
                        Cycle #{ren.cycleNumber}
                      </span>
                      <StatusBadge
                        tone={
                          ren.status === "RENEWED"
                            ? "success"
                            : ren.status === "OVERDUE"
                              ? "danger"
                              : ren.status === "DUE"
                                ? "warning"
                                : "info"
                        }
                        size="sm"
                        dot
                      >
                        {ren.status}
                      </StatusBadge>
                    </div>
                    <p className="text-muted-foreground tabular-nums">
                      Start {formatDate(ren.startDate, "MMM d, yyyy")} · Expiry{" "}
                      {formatDate(ren.expiryDate, "MMM d, yyyy")}
                      {ren.invoiceNumber ? ` · Invoice ${ren.invoiceNumber}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-foreground tabular-nums">
                      {formatInrAmount(ren.renewalAmountInr)}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {ren.status === "RENEWED" && ren.renewedAt
                        ? `Renewed ${formatDate(ren.renewedAt, "MMM d, yyyy")}`
                        : ren.renewalDueDate < todayStr
                          ? `Expired (${formatDate(ren.renewalDueDate, "MMM d, yyyy")})`
                          : `Due ${formatDate(ren.renewalDueDate, "MMM d, yyyy")}`}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 7: ACTIVITY TIMELINE */}
      {activeTab === "activity" ? (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Client Activity & Schedule Audit Timeline ({clientActivities.length})
          </h3>
          {clientActivities.length === 0 ? (
            <EmptyState
              compact
              icon={<Activity className="size-5" />}
              title="No activity logged yet"
            />
          ) : (
            <div className="space-y-2.5">
              {clientActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 text-xs"
                >
                  <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    {act.type === "RENEWAL_COMPLETED" ? (
                      <RefreshCw className="size-3.5" />
                    ) : act.type === "SCHEDULE_MODIFIED" ? (
                      <AlertTriangle className="size-3.5" />
                    ) : (
                      <Activity className="size-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-foreground">
                        {act.title}
                      </p>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatDate(act.timestamp, "MMM d, yyyy")}
                      </span>
                    </div>
                    <p className="text-muted-foreground">{act.summary}</p>
                    <p className="text-[10px] text-muted-foreground">
                      By {act.actorName}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Sub-Dialogs */}
      <RecordPaymentDialog
        open={payState !== null}
        onOpenChange={(o) => {
          if (!o) setPayState(null);
        }}
        client={client}
        openBills={openBills}
        initialBillId={payState?.billId}
        onSubmit={(clientId, values) => {
          const payment = recordPayment(clientId, values);
          if (payment) {
            const matchedBill = bills.find((b) => b.id === payment.billId);
            if (matchedBill) {
              setReceiptState({
                bill: {
                  ...matchedBill,
                  paidAmountInr: payment.totalPaidAfterInr,
                  balanceInr: payment.balanceAfterInr,
                  status: payment.balanceAfterInr === 0 ? "PAID" : "PARTIAL",
                },
                payment,
              });
            }
          }
        }}
      />

      <EditPaymentDialog
        open={editingPayment !== null}
        onOpenChange={(o) => {
          if (!o) setEditingPayment(null);
        }}
        payment={editingPayment}
        onSubmit={editPayment}
      />

      <ClientBillReceiptDialog
        open={receiptState !== null}
        onOpenChange={(o) => {
          if (!o) setReceiptState(null);
        }}
        client={client}
        bill={receiptState?.bill ?? null}
        payment={receiptState?.payment ?? null}
        billPayments={
          receiptState
            ? clientPayments.filter((p) => p.billId === receiptState.bill.id)
            : []
        }
      />

      <ReviseScheduleDialog
        open={reviseContract !== null}
        onOpenChange={(o) => {
          if (!o) setReviseContract(null);
        }}
        contract={reviseContract}
        stages={
          reviseContract
            ? clientStages.filter((s) => s.contractId === reviseContract.id)
            : []
        }
        onSubmit={({ contractId, revisedStages, reason }) =>
          reviseContractSchedule({
            clientId: client.id,
            contractId,
            revisedStages,
            reason,
          })
        }
      />

      <ContractAdjustmentDialog
        open={adjustContract !== null}
        onOpenChange={(o) => {
          if (!o) setAdjustContract(null);
        }}
        contract={adjustContract}
        onSubmit={(contractId, values) =>
          applyContractAdjustment(client.id, contractId, values)
        }
      />

      <CompleteRenewalDialog
        open={renewalModalOpen}
        onOpenChange={setRenewalModalOpen}
        client={client}
        onSubmit={completeRenewal}
      />

      <ConfirmDialog
        open={confirmMarkPaidBill !== null}
        onOpenChange={(o) => {
          if (!o) setConfirmMarkPaidBill(null);
        }}
        title="Confirm Full Invoice Settlement"
        description={
          confirmMarkPaidBill
            ? `Record full payment of ${formatInrAmount(confirmMarkPaidBill.balanceInr)} for ${confirmMarkPaidBill.invoiceNumber}?`
            : undefined
        }
        confirmLabel="Confirm Payment"
        onConfirm={() => {
          if (confirmMarkPaidBill) {
            markBillPaid(confirmMarkPaidBill.id);
          }
        }}
      />
    </div>
  );
}
