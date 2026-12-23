"use client";

import { useMemo, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BellRing,
  Building2,
  CalendarClock,
  CreditCard,
  ExternalLink,
  Plus,
  Receipt,
  RefreshCw,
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
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import { Toolbar } from "@/components/layout/toolbar";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters";
import type { StatusTone } from "@/types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import { useClientConversionStore } from "../stores/client-conversion-store";
import type {
  BillingCycle,
  BillPaymentStatus,
  ClientBillRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import { formatInrAmount } from "../utils/client.utils";
import { ClientBillReceiptDialog } from "./ClientBillReceiptDialog";
import { ClientDetailsDrawer } from "./ClientDetailsDrawer";
import { CompleteRenewalDialog } from "./CompleteRenewalDialog";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

interface ClientTableRow {
  readonly client: ClientRecord;
  readonly quotationTotalInr: number;
  readonly totalPaidInr: number;
  readonly balanceInr: number;
  readonly overdueAmountInr: number;
  readonly nextRenewalDate: string | null;
}

const columnHelper = createCrmColumnHelper<ClientTableRow>();

const BILL_STATUS_TONE: Record<BillPaymentStatus, StatusTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export function ClientsManagementView() {
  const router = useRouter();
  const openNewContractSetup = useClientConversionStore(
    (s) => s.openNewContractSetup,
  );
  const {
    clients,
    bills,
    payments,
    notifications,
    todayStr,
    isLoading,
    getClientOverview,
    recordPayment,
    completeRenewal,
  } = useClientsManagement();

  const [search, setSearch] = useState("");
  const [cycles, setCycles] = useState<BillingCycle[]>([]);
  const [statuses, setStatuses] = useState<BillPaymentStatus[]>([]);
  const [dueWindows, setDueWindows] = useState<string[]>([]);
  const [drawerClientId, setDrawerClientId] = useState<string | null>(null);
  const [renewClient, setRenewClient] = useState<ClientRecord | null>(null);
  const [paymentDialogState, setPaymentDialogState] = useState<{
    readonly client: ClientRecord;
    readonly billId?: string;
  } | null>(null);
  const [receiptState, setReceiptState] = useState<{
    readonly client: ClientRecord;
    readonly bill: ClientBillRecord;
    readonly payment: ClientPaymentRecord | null;
  } | null>(null);

  const clientRows = useMemo<readonly ClientTableRow[]>(() => {
    return clients.map((client) => {
      const ov = getClientOverview(client.id);
      return {
        client,
        quotationTotalInr: ov?.effectiveContractTotalInr ?? client.billAmountInr,
        totalPaidInr: ov?.totalPaidInr ?? 0,
        balanceInr: ov?.remainingBalanceInr ?? 0,
        overdueAmountInr: ov?.overdueAmountInr ?? 0,
        nextRenewalDate: ov?.nextRenewalDate ?? null,
      };
    });
  }, [clients, getClientOverview]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return clientRows.filter((row) => {
      const { client } = row;
      if (query) {
        const haystack = [
          client.id,
          client.leadId,
          client.businessName,
          client.contactPerson,
          client.phone,
          client.locationLabel,
          client.requiredService,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      if (cycles.length > 0 && !cycles.includes(client.billingCycle)) {
        return false;
      }
      if (statuses.length > 0 && !statuses.includes(client.paymentStatus)) {
        return false;
      }
      if (dueWindows.length > 0) {
        const bucket =
          row.balanceInr === 0
            ? "settled"
            : row.overdueAmountInr > 0 || client.paymentStatus === "OVERDUE"
              ? "overdue"
              : client.nextDueDate === todayStr
                ? "due_today"
                : "pending";
        if (!dueWindows.includes(bucket)) {
          return false;
        }
      }
      return true;
    });
  }, [clientRows, cycles, dueWindows, search, statuses, todayStr]);

  const drawerClient = useMemo(
    () =>
      drawerClientId
        ? (clients.find((c) => c.id === drawerClientId) ?? null)
        : null,
    [clients, drawerClientId],
  );

  const stats = useMemo(() => {
    const totalQuotation = clientRows.reduce(
      (s, r) => s + r.quotationTotalInr,
      0,
    );
    const totalCollected = clientRows.reduce((s, r) => s + r.totalPaidInr, 0);
    const totalBalance = clientRows.reduce((s, r) => s + r.balanceInr, 0);
    const overdueClients = clientRows.filter(
      (r) => r.overdueAmountInr > 0,
    ).length;

    return {
      total: clients.length,
      totalQuotation,
      totalCollected,
      totalBalance,
      overdueClients,
      alertsCount: notifications.filter((n) => !n.acknowledged).length,
    };
  }, [clientRows, clients.length, notifications]);

  const cycleOptions: readonly FilterOption<BillingCycle>[] = [
    {
      label: "Monthly",
      value: "MONTHLY",
      count: clients.filter((c) => c.billingCycle === "MONTHLY").length,
    },
    {
      label: "Yearly",
      value: "YEARLY",
      count: clients.filter((c) => c.billingCycle === "YEARLY").length,
    },
  ];

  const statusOptions: readonly FilterOption<BillPaymentStatus>[] = [
    {
      label: "Paid",
      value: "PAID",
      count: clients.filter((c) => c.paymentStatus === "PAID").length,
    },
    {
      label: "Partial",
      value: "PARTIAL",
      count: clients.filter((c) => c.paymentStatus === "PARTIAL").length,
    },
    {
      label: "Pending",
      value: "PENDING",
      count: clients.filter((c) => c.paymentStatus === "PENDING").length,
    },
    {
      label: "Overdue",
      value: "OVERDUE",
      count: clients.filter((c) => c.paymentStatus === "OVERDUE").length,
    },
  ];

  const dueOptions: readonly FilterOption<string>[] = [
    {
      label: "Overdue",
      value: "overdue",
      count: clientRows.filter(
        (r) =>
          r.balanceInr > 0 &&
          (r.overdueAmountInr > 0 || r.client.paymentStatus === "OVERDUE"),
      ).length,
    },
    {
      label: "Due Today",
      value: "due_today",
      count: clientRows.filter(
        (r) =>
          r.balanceInr > 0 &&
          r.overdueAmountInr === 0 &&
          r.client.paymentStatus !== "OVERDUE" &&
          r.client.nextDueDate === todayStr,
      ).length,
    },
    {
      label: "Pending Due",
      value: "pending",
      count: clientRows.filter(
        (r) =>
          r.balanceInr > 0 &&
          r.overdueAmountInr === 0 &&
          r.client.paymentStatus !== "OVERDUE" &&
          r.client.nextDueDate !== todayStr,
      ).length,
    },
    {
      label: "Paid / Settled",
      value: "settled",
      count: clientRows.filter((r) => r.balanceInr === 0).length,
    },
  ];

  const hasFilters =
    search.trim().length > 0 ||
    cycles.length > 0 ||
    statuses.length > 0 ||
    dueWindows.length > 0;

  const resetFilters = () => {
    setSearch("");
    setCycles([]);
    setStatuses([]);
    setDueWindows([]);
  };

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => row.client.id, {
          id: "id",
          header: "Client ID",
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="font-mono text-xs font-medium text-foreground">
                {row.original.client.id}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {row.original.client.leadId || "Manual"}
              </span>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.client.businessName, {
          id: "businessName",
          header: "Client & Service",
          cell: ({ row }) => (
            <div className="min-w-[185px] max-w-[230px]">
              <p
                title={row.original.client.businessName}
                className="truncate font-medium text-foreground"
              >
                {row.original.client.businessName}
              </p>
              <p
                title={`${row.original.client.contactPerson} · ${row.original.client.phone}`}
                className="truncate text-xs text-muted-foreground"
              >
                {row.original.client.contactPerson} ·{" "}
                {row.original.client.phone}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.quotationTotalInr, {
          id: "quotationTotalInr",
          header: "Quotation",
          cell: ({ getValue }) => (
            <span className="font-medium text-foreground tabular-nums">
              {formatInrAmount(getValue())}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.totalPaidInr, {
          id: "totalPaidInr",
          header: "Paid",
          cell: ({ getValue }) => (
            <span className="font-medium text-success tabular-nums">
              {formatInrAmount(getValue())}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.balanceInr, {
          id: "balanceInr",
          header: "Balance",
          cell: ({ getValue }) => (
            <span className="font-semibold text-foreground tabular-nums">
              {formatInrAmount(getValue())}
            </span>
          ),
        }),
        columnHelper.accessor((row) => row.client.nextDueDate, {
          id: "nextDueDate",
          header: "Next Due / Renewal",
          cell: ({ row }) => (
            <div className="flex flex-col text-xs tabular-nums">
              <span className="text-foreground">
                Due {formatDate(row.original.client.nextDueDate, "MMM d, yyyy")}
              </span>
              {row.original.nextRenewalDate ? (
                <span className="text-[10px] text-muted-foreground">
                  Ren{" "}
                  {formatDate(row.original.nextRenewalDate, "MMM d, yyyy")}
                </span>
              ) : null}
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.client.paymentStatus, {
          id: "paymentStatus",
          header: "Status",
          cell: ({ getValue }) => {
            const status = getValue();
            return (
              <StatusBadge tone={BILL_STATUS_TONE[status]} size="sm" dot>
                {status}
              </StatusBadge>
            );
          },
        }),
      ]),
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Clients"
        badge={
          <StatusBadge tone="info" size="sm">
            {stats.total} Clients
          </StatusBadge>
        }
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Client Management", href: "/admin/clients" },
          { label: "All Clients" },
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
              <span>Renewal & Due Alerts ({stats.alertsCount})</span>
            </Button>
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href={"/admin/clients/billing" as Route} />}
              className="h-9 gap-1.5 shadow-xs"
            >
              <Receipt className="size-3.5" aria-hidden="true" />
              <span>Payment Dashboard</span>
            </Button>
          </div>
        }
      />

      <ResponsiveGrid columns={4} gap="md">
        <StatCard
          label="Contract Portfolio"
          value={formatInrAmount(stats.totalQuotation)}
          icon={<Building2 className="size-5" />}
          tone="primary"
          trend={{ value: `${stats.total} Clients`, direction: "neutral" }}
          isLoading={isLoading}
        />
        <StatCard
          label="Revenue Collected"
          value={formatInrAmount(stats.totalCollected)}
          icon={<CreditCard className="size-5" />}
          tone="success"
          isLoading={isLoading}
        />
        <StatCard
          label="Outstanding Balance"
          value={formatInrAmount(stats.totalBalance)}
          icon={<CalendarClock className="size-5" />}
          tone={stats.totalBalance > 0 ? "warning" : "default"}
          isLoading={isLoading}
        />
        <StatCard
          label="Overdue Accounts"
          value={stats.overdueClients}
          icon={<AlertTriangle className="size-5" />}
          tone={stats.overdueClients > 0 ? "danger" : "default"}
          isLoading={isLoading}
        />
      </ResponsiveGrid>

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
          placeholder="Search client, service, phone, ID..."
          className="w-full sm:w-64"
        />
        <FilterDropdown
          label="Plan"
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
        <FilterDropdown
          label="Due Status"
          options={dueOptions}
          selectedValues={dueWindows}
          onChange={setDueWindows}
        />
      </Toolbar>

      <ReusableDataTable
        data={filteredRows}
        columns={columns}
        getRowId={(row) => row.client.id}
        enableSorting
        enablePagination
        initialPageSize={10}
        isLoading={isLoading}
        onRowClick={(row) => setDrawerClientId(row.client.id)}
        renderRowActions={(row) => (
          <ActionDropdown
            label={`${row.client.id} Actions`}
            viewLabel="Open 7-Tab Drawer"
            onView={() => setDrawerClientId(row.client.id)}
            actions={[
              {
                id: "full-profile",
                label: "Open Full Client Page",
                icon: <ExternalLink className="size-4" />,
                onClick: () =>
                  router.push(`/admin/clients/${row.client.id}` as Route),
              },
              ...(row.balanceInr > 0
                ? [
                    {
                      id: "record-payment",
                      label: "Record Payment",
                      icon: <CreditCard className="size-4" />,
                      onClick: () =>
                        setPaymentDialogState({ client: row.client }),
                    },
                  ]
                : []),
              {
                id: "new-contract",
                label: "New Quotation / Service",
                icon: <Plus className="size-4" />,
                onClick: () => openNewContractSetup(row.client.id),
              },
              {
                id: "renew-contract",
                label: "Process Yearly Renewal",
                icon: <RefreshCw className="size-4" />,
                onClick: () => setRenewClient(row.client),
              },
              ...(row.client.leadId
                ? [
                    {
                      id: "open-lead",
                      label: `Origin Lead (${row.client.leadId})`,
                      icon: <ExternalLink className="size-4" />,
                      separatorBefore: true,
                      onClick: () =>
                        router.push(
                          `/admin/leads?leadId=${row.client.leadId}` as Route,
                        ),
                    },
                  ]
                : []),
            ]}
          />
        )}
        emptyTitle="No converted clients yet"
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

      <ClientDetailsDrawer
        open={drawerClient !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDrawerClientId(null);
          }
        }}
        client={drawerClient}
      />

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

      <CompleteRenewalDialog
        open={renewClient !== null}
        onOpenChange={(open) => {
          if (!open) setRenewClient(null);
        }}
        client={renewClient}
        onSubmit={completeRenewal}
      />
    </div>
  );
}
