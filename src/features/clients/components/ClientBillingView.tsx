"use client";

import { useMemo, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import {
  endOfWeek,
  isWithinInterval,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  Pencil,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  FilterDropdown,
  type FilterOption,
} from "@/components/common/filter-dropdown";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import {
  createCrmColumnHelper,
  ReusableDataTable,
} from "@/components/data-table";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import { Toolbar } from "@/components/layout/toolbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import type {
  BillingCycle,
  BillPaymentStatus,
  ClientBillRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import {
  addMonthsIso,
  formatInrAmount,
  INVOICE_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "../utils/client.utils";
import { ClientBillingSetupDialog } from "./ClientBillingSetupDialog";
import { ClientBillReceiptDialog } from "./ClientBillReceiptDialog";
import { ClientPaymentCharts } from "./ClientPaymentCharts";
import { CompleteRenewalDialog } from "./CompleteRenewalDialog";
import { EditPaymentDialog } from "./EditPaymentDialog";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

type BillingTab = "bills" | "payments";
type DateFilterPreset = "all" | "today" | "week" | "month" | "custom";

interface EnrichedBillRow {
  readonly bill: ClientBillRecord;
  readonly client: ClientRecord | null;
  readonly businessName: string;
  readonly phone: string;
}

interface EnrichedPaymentRow {
  readonly payment: ClientPaymentRecord;
  readonly client: ClientRecord | null;
  readonly businessName: string;
  readonly linkedBill: ClientBillRecord | null;
}

const billColumnHelper = createCrmColumnHelper<EnrichedBillRow>();
const paymentColumnHelper = createCrmColumnHelper<EnrichedPaymentRow>();

const BILL_STATUS_TONE: Record<BillPaymentStatus, StatusTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

function matchesDatePreset(
  dateStr: string,
  preset: DateFilterPreset,
  todayStr: string,
  customFrom: string,
  customTo: string,
): boolean {
  if (preset === "all") return true;
  if (preset === "today") return dateStr === todayStr;

  const parsedTarget = parseISO(dateStr);
  const parsedToday = parseISO(todayStr);
  if (Number.isNaN(parsedTarget.getTime()) || Number.isNaN(parsedToday.getTime())) {
    return true;
  }

  if (preset === "week") {
    return isWithinInterval(parsedTarget, {
      start: startOfWeek(parsedToday, { weekStartsOn: 1 }),
      end: endOfWeek(parsedToday, { weekStartsOn: 1 }),
    });
  }

  if (preset === "month") {
    return dateStr.slice(0, 7) === todayStr.slice(0, 7);
  }

  if (preset === "custom") {
    if (customFrom && dateStr < customFrom) return false;
    if (customTo && dateStr > customTo) return false;
  }

  return true;
}

export function ClientBillingView() {
  const {
    clients,
    bills,
    payments,
    renewals,
    todayStr,
    isLoading,
    createBill,
    recordPayment,
    editPayment,
    markBillPaid,
    completeRenewal,
  } = useClientsManagement();

  const [activeTab, setActiveTab] = useState<BillingTab>("bills");
  const [search, setSearch] = useState("");
  const [datePreset, setDatePreset] = useState<DateFilterPreset>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [cycles, setCycles] = useState<BillingCycle[]>([]);
  const [statuses, setStatuses] = useState<BillPaymentStatus[]>([]);
  const [dueWindows, setDueWindows] = useState<string[]>([]);
  const [selectedClientForBill, setSelectedClientForBill] =
    useState<ClientRecord | null>(null);
  const [isPickClientOpen, setIsPickClientOpen] = useState(false);
  const [paymentDialogState, setPaymentDialogState] = useState<{
    readonly client: ClientRecord;
    readonly billId?: string;
  } | null>(null);
  const [editingPayment, setEditingPayment] =
    useState<ClientPaymentRecord | null>(null);
  const [renewClient, setRenewClient] = useState<ClientRecord | null>(null);
  const [confirmMarkPaidBill, setConfirmMarkPaidBill] =
    useState<ClientBillRecord | null>(null);
  const [receiptState, setReceiptState] = useState<{
    readonly client: ClientRecord;
    readonly bill: ClientBillRecord;
    readonly payment: ClientPaymentRecord | null;
  } | null>(null);

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients],
  );
  const billMap = useMemo(
    () => new Map(bills.map((b) => [b.id, b])),
    [bills],
  );

  const enrichedBillRows = useMemo<readonly EnrichedBillRow[]>(
    () =>
      bills.map((bill) => {
        const client = clientMap.get(bill.clientId) ?? null;
        return {
          bill,
          client,
          businessName: client?.businessName ?? bill.clientId,
          phone: client?.phone ?? "",
        };
      }),
    [bills, clientMap],
  );

  const enrichedPaymentRows = useMemo<readonly EnrichedPaymentRow[]>(
    () =>
      payments.map((payment) => {
        const client = clientMap.get(payment.clientId) ?? null;
        const linkedBill =
          billMap.get(payment.billId) ??
          billMap.get(payment.generatedBillId) ??
          null;
        return {
          payment,
          client,
          businessName: client?.businessName ?? payment.clientId,
          linkedBill,
        };
      }),
    [billMap, clientMap, payments],
  );

  const filteredBillRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return enrichedBillRows.filter((row) => {
      if (query) {
        const haystack = [
          row.bill.id,
          row.bill.invoiceNumber,
          row.bill.title,
          row.bill.clientId,
          row.businessName,
          row.phone,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      if (cycles.length > 0 && !cycles.includes(row.bill.billingCycle)) {
        return false;
      }
      if (statuses.length > 0 && !statuses.includes(row.bill.status)) {
        return false;
      }
      if (dueWindows.length > 0) {
        const bucket =
          row.bill.balanceInr === 0
            ? "paid"
            : row.bill.status === "OVERDUE"
              ? "overdue"
              : row.bill.dueDate === todayStr
                ? "due_today"
                : "pending";
        if (!dueWindows.includes(bucket)) {
          return false;
        }
      }
      if (
        !matchesDatePreset(
          row.bill.dueDate,
          datePreset,
          todayStr,
          customFrom,
          customTo,
        )
      ) {
        return false;
      }
      return true;
    });
  }, [
    customFrom,
    customTo,
    cycles,
    datePreset,
    dueWindows,
    enrichedBillRows,
    search,
    statuses,
    todayStr,
  ]);

  const filteredPaymentRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return enrichedPaymentRows.filter((row) => {
      if (query) {
        const haystack = [
          row.payment.id,
          row.payment.receiptNumber,
          row.payment.generatedInvoiceNumber,
          row.payment.description,
          row.businessName,
          row.payment.referenceNo ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      if (cycles.length > 0 && !cycles.includes(row.payment.billingCycle)) {
        return false;
      }
      if (statuses.length > 0 && !statuses.includes(row.payment.status)) {
        return false;
      }
      if (
        !matchesDatePreset(
          row.payment.paymentDate,
          datePreset,
          todayStr,
          customFrom,
          customTo,
        )
      ) {
        return false;
      }
      return true;
    });
  }, [
    customFrom,
    customTo,
    cycles,
    datePreset,
    enrichedPaymentRows,
    search,
    statuses,
    todayStr,
  ]);

  const stats = useMemo(() => {
    const activeBills = bills.filter((b) => !b.isPreservedHistorical);
    const totalCollected = payments.reduce((sum, p) => sum + p.paidAmountInr, 0);
    const totalOutstanding = activeBills.reduce(
      (sum, b) => sum + b.balanceInr,
      0,
    );
    const overdueAmount = activeBills
      .filter((b) => b.status === "OVERDUE")
      .reduce((sum, b) => sum + b.balanceInr, 0);
    const overdueCount = activeBills.filter((b) => b.status === "OVERDUE").length;

    const currentMonthPrefix = todayStr.slice(0, 7);
    const thisMonthCollected = payments
      .filter((p) => p.paymentDate.startsWith(currentMonthPrefix))
      .reduce((sum, p) => sum + p.paidAmountInr, 0);

    const next30Date = addMonthsIso(todayStr, 1);
    const upcomingPayments = activeBills.filter(
      (b) =>
        b.balanceInr > 0 && b.dueDate >= todayStr && b.dueDate <= next30Date,
    );
    const upcomingPaymentsAmount = upcomingPayments.reduce(
      (sum, b) => sum + b.balanceInr,
      0,
    );

    const upcomingRenewals = renewals.filter(
      (r) =>
        r.status !== "RENEWED" &&
        r.status !== "SKIPPED" &&
        r.renewalDueDate <= next30Date,
    );

    return {
      totalBills: bills.length,
      totalCollected,
      totalOutstanding,
      overdueAmount,
      overdueCount,
      thisMonthCollected,
      upcomingPaymentsCount: upcomingPayments.length,
      upcomingPaymentsAmount,
      upcomingRenewalsCount: upcomingRenewals.length,
      monthLabel: formatDate(
        startOfMonth(parseISO(todayStr)).toISOString(),
        "MMM yyyy",
      ),
    };
  }, [bills, payments, renewals, todayStr]);

  const cycleOptions: readonly FilterOption<BillingCycle>[] = [
    {
      label: "Monthly",
      value: "MONTHLY",
      count: bills.filter((b) => b.billingCycle === "MONTHLY").length,
    },
    {
      label: "Yearly",
      value: "YEARLY",
      count: bills.filter((b) => b.billingCycle === "YEARLY").length,
    },
  ];

  const statusOptions: readonly FilterOption<BillPaymentStatus>[] = [
    {
      label: "Paid",
      value: "PAID",
      count: bills.filter((b) => b.status === "PAID").length,
    },
    {
      label: "Partially Paid",
      value: "PARTIAL",
      count: bills.filter((b) => b.status === "PARTIAL").length,
    },
    {
      label: "Pending",
      value: "PENDING",
      count: bills.filter((b) => b.status === "PENDING").length,
    },
    {
      label: "Overdue",
      value: "OVERDUE",
      count: bills.filter((b) => b.status === "OVERDUE").length,
    },
  ];

  const hasFilters =
    search.trim().length > 0 ||
    cycles.length > 0 ||
    statuses.length > 0 ||
    dueWindows.length > 0 ||
    datePreset !== "all";

  const dueWindowOptions: readonly FilterOption<string>[] = [
    {
      label: "Overdue",
      value: "overdue",
      count: enrichedBillRows.filter(
        (r) => r.bill.balanceInr > 0 && r.bill.status === "OVERDUE",
      ).length,
    },
    {
      label: "Due Today",
      value: "due_today",
      count: enrichedBillRows.filter(
        (r) =>
          r.bill.balanceInr > 0 &&
          r.bill.status !== "OVERDUE" &&
          r.bill.dueDate === todayStr,
      ).length,
    },
    {
      label: "Pending Due",
      value: "pending",
      count: enrichedBillRows.filter(
        (r) =>
          r.bill.balanceInr > 0 &&
          r.bill.status !== "OVERDUE" &&
          r.bill.dueDate !== todayStr,
      ).length,
    },
    {
      label: "Paid",
      value: "paid",
      count: enrichedBillRows.filter((r) => r.bill.balanceInr === 0).length,
    },
  ];

  const resetFilters = () => {
    setSearch("");
    setCycles([]);
    setStatuses([]);
    setDueWindows([]);
    setDatePreset("all");
    setCustomFrom("");
    setCustomTo("");
  };

  const billColumns = useMemo(
    () =>
      billColumnHelper.columns([
        billColumnHelper.accessor((row) => row.bill.invoiceNumber, {
          id: "invoiceNumber",
          header: "Invoice",
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="font-mono text-xs font-semibold text-foreground">
                {row.original.bill.invoiceNumber}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {INVOICE_TYPE_LABELS[row.original.bill.invoiceType]}
              </span>
            </div>
          ),
        }),
        billColumnHelper.accessor((row) => row.businessName, {
          id: "businessName",
          header: "Client & Stage",
          cell: ({ row }) => (
            <div className="min-w-[185px] max-w-[230px]">
              <p
                title={row.original.businessName}
                className="truncate font-medium text-foreground"
              >
                {row.original.businessName}
              </p>
              <p
                title={row.original.bill.title}
                className="truncate text-xs text-muted-foreground"
              >
                {row.original.bill.title}
              </p>
            </div>
          ),
        }),
        billColumnHelper.accessor((row) => row.bill.amountInr, {
          id: "amountInr",
          header: "Total",
          cell: ({ row }) => (
            <span className="font-medium text-foreground tabular-nums">
              {formatInrAmount(row.original.bill.amountInr)}
            </span>
          ),
        }),
        billColumnHelper.accessor((row) => row.bill.paidAmountInr, {
          id: "paidAmountInr",
          header: "Paid",
          cell: ({ row }) => (
            <span className="font-medium text-success tabular-nums">
              {formatInrAmount(row.original.bill.paidAmountInr)}
            </span>
          ),
        }),
        billColumnHelper.accessor((row) => row.bill.balanceInr, {
          id: "balanceInr",
          header: "Balance",
          cell: ({ row }) => (
            <span className="font-semibold text-foreground tabular-nums">
              {formatInrAmount(row.original.bill.balanceInr)}
            </span>
          ),
        }),
        billColumnHelper.accessor((row) => row.bill.dueDate, {
          id: "dueDate",
          header: "Due Date",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-sm text-foreground tabular-nums">
              {formatDate(row.original.bill.dueDate, "MMM d, yyyy")}
            </span>
          ),
        }),
        billColumnHelper.accessor((row) => row.bill.status, {
          id: "status",
          header: "Status",
          cell: ({ row }) => (
            <StatusBadge
              tone={BILL_STATUS_TONE[row.original.bill.status]}
              size="sm"
              dot
            >
              {row.original.bill.status}
            </StatusBadge>
          ),
        }),
      ]),
    [],
  );

  const paymentColumns = useMemo(
    () =>
      paymentColumnHelper.columns([
        paymentColumnHelper.accessor((row) => row.payment.id, {
          id: "receiptNumber",
          header: "Payment / Receipt",
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="font-mono text-xs font-semibold text-foreground">
                {row.original.payment.receiptNumber}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {row.original.payment.id} ·{" "}
                {row.original.payment.generatedInvoiceNumber}
              </span>
            </div>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.businessName, {
          id: "businessName",
          header: "Client & Description",
          cell: ({ row }) => (
            <div className="min-w-[185px] max-w-[230px]">
              <p
                title={row.original.businessName}
                className="truncate font-medium text-foreground"
              >
                {row.original.businessName}
              </p>
              <p
                title={row.original.payment.description}
                className="truncate text-xs text-muted-foreground"
              >
                {row.original.payment.description}
              </p>
            </div>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.payment.paidAmountInr, {
          id: "paidAmountInr",
          header: "Paid Amount",
          cell: ({ row }) => (
            <span className="font-semibold text-success tabular-nums">
              {formatInrAmount(row.original.payment.paidAmountInr)}
            </span>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.payment.balanceAfterInr, {
          id: "balanceAfterInr",
          header: "Balance After",
          cell: ({ row }) => (
            <span className="font-medium text-foreground tabular-nums">
              {formatInrAmount(row.original.payment.balanceAfterInr)}
            </span>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.payment.paymentMethod, {
          id: "paymentMethod",
          header: "Method & Ref",
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="text-xs font-medium text-foreground">
                {PAYMENT_METHOD_LABELS[row.original.payment.paymentMethod]}
              </span>
              {row.original.payment.referenceNo ? (
                <span className="font-mono text-[10px] text-muted-foreground">
                  {row.original.payment.referenceNo}
                </span>
              ) : null}
            </div>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.payment.status, {
          id: "status",
          header: "Status",
          cell: ({ row }) => (
            <StatusBadge
              tone={BILL_STATUS_TONE[row.original.payment.status]}
              size="sm"
              dot
            >
              {row.original.payment.status}
            </StatusBadge>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.payment.paymentDate, {
          id: "paymentDate",
          header: "Paid / Due",
          cell: ({ row }) => (
            <div className="flex flex-col text-xs tabular-nums">
              <span className="text-foreground">
                {formatDate(row.original.payment.paymentDate, "MMM d, yyyy")}
              </span>
              <span className="text-[10px] text-muted-foreground">
                Due {formatDate(row.original.payment.dueDate, "MMM d, yyyy")}
              </span>
            </div>
          ),
        }),
      ]),
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Dashboard & Invoices"
        badge={
          <StatusBadge tone="info" size="sm">
            {stats.totalBills} Invoices
          </StatusBadge>
        }
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Client Management", href: "/admin/clients" },
          { label: "Payment Dashboard" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={"/admin/clients/notifications" as Route} />}
              className="h-9 gap-1.5 bg-surface shadow-xs"
            >
              <BellRing className="size-3.5" aria-hidden="true" />
              <span>Renewal & Due Alerts</span>
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={clients.length === 0}
              onClick={() => {
                if (clients.length === 1) {
                  setSelectedClientForBill(clients[0] ?? null);
                } else {
                  setIsPickClientOpen(true);
                }
              }}
              className="h-9 gap-1.5 shadow-xs"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>New Invoice</span>
            </Button>
          </div>
        }
      />

      <ResponsiveGrid columns={4} gap="md">
        <StatCard
          label="Revenue Collected"
          value={formatInrAmount(stats.totalCollected)}
          icon={<CheckCircle2 className="size-5" />}
          tone="success"
          trend={{
            value: `${formatInrAmount(stats.thisMonthCollected)}`,
            direction: stats.thisMonthCollected > 0 ? "up" : "neutral",
            label: `in ${stats.monthLabel}`,
          }}
          isLoading={isLoading}
        />
        <StatCard
          label="Outstanding Balance"
          value={formatInrAmount(stats.totalOutstanding)}
          icon={<Clock className="size-5" />}
          tone={stats.totalOutstanding > 0 ? "warning" : "default"}
          trend={{
            value: `${formatInrAmount(stats.upcomingPaymentsAmount)}`,
            direction: "neutral",
            label: `${stats.upcomingPaymentsCount} due in 30d`,
          }}
          isLoading={isLoading}
        />
        <StatCard
          label="Overdue Payments"
          value={formatInrAmount(stats.overdueAmount)}
          icon={<AlertTriangle className="size-5" />}
          tone={stats.overdueAmount > 0 ? "danger" : "default"}
          trend={{
            value: `${stats.overdueCount} invoice(s)`,
            direction: stats.overdueCount > 0 ? "down" : "neutral",
          }}
          isLoading={isLoading}
        />
        <StatCard
          label="Upcoming Renewals"
          value={stats.upcomingRenewalsCount}
          icon={<RefreshCw className="size-5" />}
          tone={stats.upcomingRenewalsCount > 0 ? "warning" : "default"}
          trend={{
            value: `${stats.totalBills} invoices`,
            direction: "neutral",
            label: "total issued",
          }}
          isLoading={isLoading}
        />
      </ResponsiveGrid>

      {/* Collection & Balance Charts */}
      <ClientPaymentCharts bills={bills} payments={payments} />

      {/* Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Billing workspace views"
        className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "bills"}
          onClick={() => setActiveTab("bills")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors",
            activeTab === "bills"
              ? "border-primary/30 bg-primary/10 text-primary shadow-xs"
              : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
          )}
        >
          <Receipt className="size-3.5" />
          <span>Invoices & Dues</span>
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
            {bills.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "payments"}
          onClick={() => setActiveTab("payments")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors",
            activeTab === "payments"
              ? "border-primary/30 bg-primary/10 text-primary shadow-xs"
              : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
          )}
        >
          <History className="size-3.5" />
          <span>Payment History</span>
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
            {payments.length}
          </span>
        </button>
      </div>

      {isPickClientOpen ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
          <select
            className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-sm"
            defaultValue=""
            onChange={(e) => {
              const found =
                clients.find((c) => c.id === e.target.value) ?? null;
              if (found) {
                setIsPickClientOpen(false);
                setSelectedClientForBill(found);
              }
            }}
          >
            <option value="">Select client for new invoice...</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.businessName} ({client.billingCycle})
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsPickClientOpen(false)}
          >
            Cancel
          </Button>
        </div>
      ) : null}

      {/* Date Range Presets + Status Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "All Dates" },
              { id: "today", label: "Today" },
              { id: "week", label: "This Week" },
              { id: "month", label: "This Month" },
              { id: "custom", label: "Custom Range" },
            ] as const
          ).map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant={datePreset === preset.id ? "default" : "outline"}
              onClick={() => setDatePreset(preset.id)}
              className="h-8 text-xs"
            >
              {preset.label}
            </Button>
          ))}

          {datePreset === "custom" ? (
            <div className="flex flex-wrap items-center gap-2 pl-1">
              <Input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                aria-label="From date"
                className="h-8 w-36 text-xs"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                aria-label="To date"
                className="h-8 w-36 text-xs"
              />
            </div>
          ) : null}
        </div>

        <Toolbar
          actions={
            hasFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-9 gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
                <span>Reset</span>
              </Button>
            ) : null
          }
        >
          <SearchInput
            value={search}
            onValueChange={setSearch}
            placeholder="Search invoice, receipt, ref, client..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            label="Cycle"
            options={cycleOptions}
            selectedValues={cycles}
            onChange={setCycles}
          />
          <FilterDropdown
            label="Status"
            options={statusOptions}
            selectedValues={statuses}
            onChange={setStatuses}
          />
          {activeTab === "bills" ? (
            <FilterDropdown
              label="Due Timing"
              options={dueWindowOptions}
              selectedValues={dueWindows}
              onChange={setDueWindows}
            />
          ) : null}
        </Toolbar>
      </div>

      {activeTab === "bills" ? (
        <ReusableDataTable
          data={filteredBillRows}
          columns={billColumns}
          getRowId={(row) => row.bill.id}
          enableSorting
          enablePagination
          initialPageSize={10}
          isLoading={isLoading}
          onRowClick={(row) => {
            if (row.client) {
              setReceiptState({
                client: row.client,
                bill: row.bill,
                payment: null,
              });
            }
          }}
          renderRowActions={(row) => (
            <ActionDropdown
              label={`${row.bill.invoiceNumber} Actions`}
              viewLabel="Preview / Print PDF"
              onView={() => {
                if (row.client) {
                  setReceiptState({
                    client: row.client,
                    bill: row.bill,
                    payment: null,
                  });
                }
              }}
              actions={[
                ...(row.client &&
                  !row.bill.isPreservedHistorical &&
                  row.bill.balanceInr > 0
                  ? [
                    {
                      id: "record-payment",
                      label: "Record Payment",
                      icon: <CreditCard className="size-4" />,
                      onClick: () =>
                        setPaymentDialogState({
                          client: row.client!,
                          billId: row.bill.id,
                        }),
                    },
                    {
                      id: "mark-paid",
                      label: "Mark Paid (Full)",
                      icon: <CheckCircle2 className="size-4" />,
                      onClick: () => setConfirmMarkPaidBill(row.bill),
                    },
                  ]
                  : []),
                ...(row.client
                  ? [
                    {
                      id: "renew",
                      label: "Process Yearly Renewal",
                      icon: <RefreshCw className="size-4" />,
                      separatorBefore: row.bill.balanceInr > 0,
                      onClick: () => setRenewClient(row.client),
                    },
                  ]
                  : []),
              ]}
            />
          )}
          emptyTitle="No invoices matched your filters"
          emptyAction={
            hasFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFilters}
              >
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ReusableDataTable
          data={filteredPaymentRows}
          columns={paymentColumns}
          getRowId={(row) => row.payment.id}
          enableSorting
          enablePagination
          initialPageSize={10}
          isLoading={isLoading}
          onRowClick={(row) => {
            if (row.client && row.linkedBill) {
              setReceiptState({
                client: row.client,
                bill: row.linkedBill,
                payment: row.payment,
              });
            }
          }}
          renderRowActions={(row) => (
            <ActionDropdown
              label={`${row.payment.receiptNumber} Actions`}
              actions={[
                {
                  id: "edit-payment",
                  label: "Edit Payment Details",
                  icon: <Pencil className="size-4" />,
                  onClick: () => setEditingPayment(row.payment),
                },
                ...(row.client && row.linkedBill
                  ? [
                    {
                      id: "print-bill",
                      label: "Receipt / Save PDF",
                      icon: <Printer className="size-4" />,
                      onClick: () =>
                        setReceiptState({
                          client: row.client!,
                          bill: row.linkedBill!,
                          payment: row.payment,
                        }),
                    },
                  ]
                  : []),
              ]}
            />
          )}
          emptyTitle="No payment transactions matched"
        />
      )}

      <RecordPaymentDialog
        open={paymentDialogState !== null}
        onOpenChange={(open) => {
          if (!open) setPaymentDialogState(null);
        }}
        client={paymentDialogState?.client ?? null}
        openBills={
          paymentDialogState
            ? bills.filter(
              (b) =>
                b.clientId === paymentDialogState.client.id &&
                !b.isPreservedHistorical &&
                b.balanceInr > 0,
            )
            : []
        }
        initialBillId={paymentDialogState?.billId}
        onSubmit={(clientId, values) => {
          const payment = recordPayment(clientId, values);
          if (payment && paymentDialogState) {
            const matchedBill = bills.find((b) => b.id === payment.billId);
            if (matchedBill) {
              setReceiptState({
                client: paymentDialogState.client,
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
        onOpenChange={(open) => {
          if (!open) setEditingPayment(null);
        }}
        payment={editingPayment}
        onSubmit={editPayment}
      />

      <ClientBillReceiptDialog
        open={receiptState !== null}
        onOpenChange={(open) => {
          if (!open) setReceiptState(null);
        }}
        client={receiptState?.client ?? null}
        bill={receiptState?.bill ?? null}
        payment={receiptState?.payment ?? null}
        billPayments={
          receiptState
            ? payments.filter((p) => p.billId === receiptState.bill.id)
            : []
        }
      />

      <ClientBillingSetupDialog
        open={selectedClientForBill !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedClientForBill(null);
        }}
        title="Create New Invoice"
        businessName={selectedClientForBill?.businessName ?? ""}
        contactLabel={
          selectedClientForBill
            ? `${selectedClientForBill.id} · ${selectedClientForBill.phone}`
            : ""
        }
        initialClient={selectedClientForBill}
        submitLabel="Create Invoice"
        onSubmit={(values) => {
          if (selectedClientForBill) {
            createBill(selectedClientForBill.id, values);
          }
        }}
      />

      <CompleteRenewalDialog
        open={renewClient !== null}
        onOpenChange={(open) => {
          if (!open) setRenewClient(null);
        }}
        client={renewClient}
        onSubmit={completeRenewal}
      />

      <ConfirmDialog
        open={confirmMarkPaidBill !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmMarkPaidBill(null);
        }}
        title="Confirm Full Payment"
        description={
          confirmMarkPaidBill
            ? `Record full settlement of ${formatInrAmount(confirmMarkPaidBill.balanceInr)} for ${confirmMarkPaidBill.invoiceNumber}?`
            : undefined
        }
        confirmLabel="Confirm Settlement"
        onConfirm={() => {
          if (confirmMarkPaidBill) {
            markBillPaid(confirmMarkPaidBill.id);
          }
        }}
      />
    </div>
  );
}
