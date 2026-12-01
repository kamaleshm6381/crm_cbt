"use client";

import { useMemo, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
} from "lucide-react";
import { ActionDropdown } from "@/components/common/action-dropdown";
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
import { Toolbar } from "@/components/layout/toolbar";
import { Button } from "@/components/ui/button";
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
import { formatInrAmount, PAYMENT_METHOD_LABELS } from "../utils/client.utils";
import { ClientBillingSetupDialog } from "./ClientBillingSetupDialog";
import { ClientBillReceiptDialog } from "./ClientBillReceiptDialog";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

type BillingTab = "bills" | "payments";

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
  readonly generatedBill: ClientBillRecord | null;
}

const billColumnHelper = createCrmColumnHelper<EnrichedBillRow>();
const paymentColumnHelper = createCrmColumnHelper<EnrichedPaymentRow>();

const BILL_STATUS_TONE: Record<BillPaymentStatus, StatusTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export function ClientBillingView() {
  const {
    clients,
    bills,
    payments,
    isLoading,
    createBill,
    recordPayment,
    markBillPaid,
  } = useClientsManagement();

  const [activeTab, setActiveTab] = useState<BillingTab>("bills");
  const [search, setSearch] = useState("");
  const [cycles, setCycles] = useState<BillingCycle[]>([]);
  const [statuses, setStatuses] = useState<BillPaymentStatus[]>([]);
  const [selectedClientForBill, setSelectedClientForBill] =
    useState<ClientRecord | null>(null);
  const [isPickClientOpen, setIsPickClientOpen] = useState(false);
  const [paymentDialogState, setPaymentDialogState] = useState<{
    readonly client: ClientRecord;
    readonly billId?: string;
  } | null>(null);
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
        const generatedBill =
          billMap.get(payment.generatedBillId) ??
          billMap.get(payment.billId) ??
          null;
        return {
          payment,
          client,
          businessName: client?.businessName ?? payment.clientId,
          generatedBill,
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
          row.bill.clientId,
          row.businessName,
          row.phone,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      if (cycles.length > 0 && !cycles.includes(row.bill.billingCycle)) {
        return false;
      }
      if (statuses.length > 0 && !statuses.includes(row.bill.status)) {
        return false;
      }
      return true;
    });
  }, [cycles, enrichedBillRows, search, statuses]);

  const filteredPaymentRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return enrichedPaymentRows.filter((row) => {
      if (query) {
        const haystack = [
          row.payment.id,
          row.payment.receiptNumber,
          row.payment.generatedInvoiceNumber,
          row.businessName,
          row.payment.referenceNo ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      if (cycles.length > 0 && !cycles.includes(row.payment.billingCycle)) {
        return false;
      }
      return true;
    });
  }, [cycles, enrichedPaymentRows, search]);

  const stats = useMemo(() => {
    const totalAmount = bills.reduce((sum, b) => sum + b.amountInr, 0);
    const paidAmount = bills.reduce((sum, b) => sum + b.paidAmountInr, 0);
    const balanceAmount = bills.reduce((sum, b) => sum + b.balanceInr, 0);
    const overdueCount = bills.filter((b) => b.status === "OVERDUE").length;

    return {
      totalBills: bills.length,
      totalAmount,
      paidAmount,
      balanceAmount,
      overdueCount,
    };
  }, [bills]);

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
      label: "Partial",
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
    search.trim().length > 0 || cycles.length > 0 || statuses.length > 0;

  const resetFilters = () => {
    setSearch("");
    setCycles([]);
    setStatuses([]);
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
              <span className="font-mono text-[10px] text-muted-foreground">
                {row.original.bill.id}
              </span>
            </div>
          ),
        }),
        billColumnHelper.accessor((row) => row.businessName, {
          id: "businessName",
          header: "Client",
          cell: ({ row }) => (
            <div className="min-w-40">
              <p className="font-medium text-foreground">
                {row.original.businessName}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {row.original.phone}
              </p>
            </div>
          ),
        }),
        billColumnHelper.accessor((row) => row.bill.billingCycle, {
          id: "billingCycle",
          header: "Cycle",
          cell: ({ row }) => (
            <StatusBadge
              tone={
                row.original.bill.billingCycle === "YEARLY" ? "default" : "info"
              }
              size="sm"
            >
              {row.original.bill.billingCycle === "YEARLY"
                ? "Yearly"
                : "Monthly"}
            </StatusBadge>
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
        paymentColumnHelper.accessor((row) => row.payment.receiptNumber, {
          id: "receiptNumber",
          header: "Receipt",
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="font-mono text-xs font-semibold text-foreground">
                {row.original.payment.receiptNumber}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {row.original.payment.id}
              </span>
            </div>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.businessName, {
          id: "businessName",
          header: "Client",
          cell: ({ row }) => (
            <span className="font-medium text-foreground">
              {row.original.businessName}
            </span>
          ),
        }),
        paymentColumnHelper.accessor(
          (row) => row.payment.generatedInvoiceNumber,
          {
            id: "generatedInvoiceNumber",
            header: "Generated Bill",
            cell: ({ row }) => (
              <span className="font-mono text-xs text-primary">
                {row.original.payment.generatedInvoiceNumber}
              </span>
            ),
          },
        ),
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
          header: "Balance",
          cell: ({ row }) => (
            <span className="font-medium text-foreground tabular-nums">
              {formatInrAmount(row.original.payment.balanceAfterInr)}
            </span>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.payment.nextDueDate, {
          id: "nextDueDate",
          header: "Next Due Date",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-sm text-foreground tabular-nums">
              {formatDate(row.original.payment.nextDueDate, "MMM d, yyyy")}
            </span>
          ),
        }),
        paymentColumnHelper.accessor((row) => row.payment.paymentMethod, {
          id: "paymentMethod",
          header: "Method",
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
        paymentColumnHelper.accessor((row) => row.payment.paymentDate, {
          id: "paymentDate",
          header: "Payment Date",
          cell: ({ row }) => (
            <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
              {formatDate(row.original.payment.paymentDate, "MMM d, yyyy")}
            </span>
          ),
        }),
      ]),
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Invoices"
        badge={
          <StatusBadge tone="info" size="sm">
            {stats.totalBills} Bills
          </StatusBadge>
        }
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Client Management", href: "/admin/clients" },
          { label: "Billing & Invoices" },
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
              <span>Monthly & Yearly Alerts</span>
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
              <span>New Bill</span>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Billed"
          value={formatInrAmount(stats.totalAmount)}
          icon={<Receipt className="size-5" />}
          tone="primary"
          isLoading={isLoading}
        />
        <StatCard
          label="Collected"
          value={formatInrAmount(stats.paidAmount)}
          icon={<CheckCircle2 className="size-5" />}
          tone="success"
          isLoading={isLoading}
        />
        <StatCard
          label="Remaining Balance"
          value={formatInrAmount(stats.balanceAmount)}
          icon={<Clock className="size-5" />}
          tone={stats.balanceAmount > 0 ? "warning" : "default"}
          isLoading={isLoading}
        />
        <StatCard
          label="Overdue Bills"
          value={stats.overdueCount}
          icon={<AlertTriangle className="size-5" />}
          tone={stats.overdueCount > 0 ? "danger" : "default"}
          isLoading={isLoading}
        />
      </div>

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
            "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
            activeTab === "bills"
              ? "border-primary/30 bg-primary/10 text-primary shadow-xs"
              : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
          )}
        >
          <Receipt className="size-3.5" />
          <span>Bills & Invoices</span>
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
              activeTab === "bills"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {bills.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "payments"}
          onClick={() => setActiveTab("payments")}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
            activeTab === "payments"
              ? "border-primary/30 bg-primary/10 text-primary shadow-xs"
              : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
          )}
        >
          <History className="size-3.5" />
          <span>Payment History</span>
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
              activeTab === "payments"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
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
            <option value="">Select client for new bill...</option>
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
          placeholder="Search invoice, receipt, client..."
          className="w-full sm:w-64"
        />
        <FilterDropdown
          label="Cycle"
          options={cycleOptions}
          selectedValues={cycles}
          onChange={setCycles}
        />
        {activeTab === "bills" ? (
          <FilterDropdown
            label="Status"
            options={statusOptions}
            selectedValues={statuses}
            onChange={setStatuses}
          />
        ) : null}
      </Toolbar>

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
              viewLabel="View / Print Bill"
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
                ...(row.client && row.bill.balanceInr > 0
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
                        onClick: () => markBillPaid(row.bill.id),
                      },
                    ]
                  : []),
                ...(row.client
                  ? [
                      {
                        id: "new-bill",
                        label: "Create Next Bill",
                        icon: <Plus className="size-4" />,
                        separatorBefore: row.bill.balanceInr > 0,
                        onClick: () => setSelectedClientForBill(row.client),
                      },
                    ]
                  : []),
              ]}
            />
          )}
          emptyTitle="No bills matched your filters"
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
            if (row.client && row.generatedBill) {
              setReceiptState({
                client: row.client,
                bill: row.generatedBill,
                payment: row.payment,
              });
            }
          }}
          renderRowActions={(row) => (
            <ActionDropdown
              label={`${row.payment.receiptNumber} Actions`}
              actions={[
                ...(row.client && row.generatedBill
                  ? [
                      {
                        id: "print-bill",
                        label: "View / Print Bill",
                        icon: <Printer className="size-4" />,
                        onClick: () =>
                          setReceiptState({
                            client: row.client!,
                            bill: row.generatedBill!,
                            payment: row.payment,
                          }),
                      },
                    ]
                  : []),
              ]}
            />
          )}
          emptyTitle="No payment history recorded yet"
        />
      )}

      <RecordPaymentDialog
        open={paymentDialogState !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPaymentDialogState(null);
          }
        }}
        client={paymentDialogState?.client ?? null}
        openBills={
          paymentDialogState
            ? bills.filter(
                (b) =>
                  b.clientId === paymentDialogState.client.id &&
                  b.balanceInr > 0,
              )
            : []
        }
        initialBillId={paymentDialogState?.billId}
        onSubmit={(clientId, values) => {
          const payment = recordPayment(clientId, values);
          if (payment && paymentDialogState) {
            const generatedBill: ClientBillRecord = {
              id: payment.generatedBillId,
              clientId,
              leadId: payment.leadId,
              invoiceNumber: payment.generatedInvoiceNumber,
              billingCycle: payment.billingCycle,
              amountInr:
                payment.balanceAfterInr > 0
                  ? payment.billTotalInr
                  : paymentDialogState.client.billAmountInr,
              paidAmountInr:
                payment.balanceAfterInr > 0 ? payment.totalPaidAfterInr : 0,
              balanceInr:
                payment.balanceAfterInr > 0
                  ? payment.balanceAfterInr
                  : paymentDialogState.client.billAmountInr,
              billDate: payment.paymentDate,
              dueDate: payment.nextDueDate,
              status: payment.balanceAfterInr > 0 ? "PARTIAL" : "PENDING",
              createdAt: payment.createdAt,
              updatedAt: payment.createdAt,
            };
            setReceiptState({
              client: paymentDialogState.client,
              bill: generatedBill,
              payment,
            });
          }
        }}
      />

      <ClientBillReceiptDialog
        open={receiptState !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReceiptState(null);
          }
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
          if (!open) {
            setSelectedClientForBill(null);
          }
        }}
        title="Create New Bill"
        businessName={selectedClientForBill?.businessName ?? ""}
        contactLabel={
          selectedClientForBill
            ? `${selectedClientForBill.id} · ${selectedClientForBill.phone}`
            : ""
        }
        initialClient={selectedClientForBill}
        submitLabel="Create Bill"
        onSubmit={(values) => {
          if (selectedClientForBill) {
            createBill(selectedClientForBill.id, values);
          }
        }}
      />
    </div>
  );
}
