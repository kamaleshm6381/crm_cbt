"use client";

import { useMemo, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BellRing,
  Building2,
  CalendarClock,
  CreditCard,
  ExternalLink,
  Pencil,
  Plus,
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
import type { StatusTone } from "@/types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import type {
  BillingCycle,
  BillPaymentStatus,
  ClientBillRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import { formatInrAmount } from "../utils/client.utils";
import { ClientBillingSetupDialog } from "./ClientBillingSetupDialog";
import { ClientBillReceiptDialog } from "./ClientBillReceiptDialog";
import { ClientDetailsDrawer } from "./ClientDetailsDrawer";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

interface ClientTableRow {
  readonly client: ClientRecord;
  readonly totalBilledInr: number;
  readonly totalPaidInr: number;
  readonly balanceInr: number;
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
  const {
    clients,
    bills,
    payments,
    notifications,
    isLoading,
    updateClientBilling,
    createBill,
    recordPayment,
  } = useClientsManagement();

  const [search, setSearch] = useState("");
  const [cycles, setCycles] = useState<BillingCycle[]>([]);
  const [statuses, setStatuses] = useState<BillPaymentStatus[]>([]);
  const [drawerClientId, setDrawerClientId] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);
  const [creatingBillClient, setCreatingBillClient] =
    useState<ClientRecord | null>(null);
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
      const clientBills = bills.filter((b) => b.clientId === client.id);
      return {
        client,
        totalBilledInr: clientBills.reduce((s, b) => s + b.amountInr, 0),
        totalPaidInr: clientBills.reduce((s, b) => s + b.paidAmountInr, 0),
        balanceInr: clientBills.reduce((s, b) => s + b.balanceInr, 0),
      };
    });
  }, [bills, clients]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return clientRows.filter(({ client }) => {
      if (query) {
        const haystack = [
          client.id,
          client.leadId,
          client.businessName,
          client.contactPerson,
          client.phone,
          client.locationLabel,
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
      return true;
    });
  }, [clientRows, cycles, search, statuses]);

  const drawerClient = useMemo(
    () =>
      drawerClientId
        ? (clients.find((c) => c.id === drawerClientId) ?? null)
        : null,
    [clients, drawerClientId],
  );

  const stats = useMemo(() => {
    const monthlyCount = clients.filter(
      (c) => c.billingCycle === "MONTHLY",
    ).length;
    const yearlyCount = clients.filter(
      (c) => c.billingCycle === "YEARLY",
    ).length;
    const totalCollected = bills.reduce((sum, b) => sum + b.paidAmountInr, 0);
    const totalBalance = bills.reduce((sum, b) => sum + b.balanceInr, 0);
    return {
      total: clients.length,
      monthlyCount,
      yearlyCount,
      totalCollected,
      totalBalance,
      alertsCount: notifications.filter((n) => !n.acknowledged).length,
    };
  }, [bills, clients, notifications]);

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

  const hasFilters =
    search.trim().length > 0 || cycles.length > 0 || statuses.length > 0;

  const resetFilters = () => {
    setSearch("");
    setCycles([]);
    setStatuses([]);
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
                {row.original.client.leadId}
              </span>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.client.businessName, {
          id: "businessName",
          header: "Client",
          cell: ({ row }) => (
            <div className="min-w-44">
              <p className="font-medium text-foreground">
                {row.original.client.businessName}
              </p>
              <p className="text-xs text-muted-foreground">
                {row.original.client.contactPerson} ·{" "}
                {row.original.client.phone}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor((row) => row.client.billingCycle, {
          id: "billingCycle",
          header: "Plan",
          cell: ({ getValue }) => {
            const cycle = getValue();
            return (
              <StatusBadge
                tone={cycle === "YEARLY" ? "default" : "info"}
                size="sm"
              >
                {cycle === "YEARLY" ? "Yearly" : "Monthly"}
              </StatusBadge>
            );
          },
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
          header: "Next Due Date",
          cell: ({ getValue }) => (
            <span className="whitespace-nowrap text-sm text-foreground tabular-nums">
              {formatDate(getValue(), "MMM d, yyyy")}
            </span>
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
              <span>Alerts ({stats.alertsCount})</span>
            </Button>
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href={"/admin/clients/billing" as Route} />}
              className="h-9 gap-1.5 shadow-xs"
            >
              <Receipt className="size-3.5" aria-hidden="true" />
              <span>Billing & Invoices</span>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Clients"
          value={stats.total}
          icon={<Building2 className="size-5" />}
          tone="primary"
          trend={{
            value: `${stats.monthlyCount}M · ${stats.yearlyCount}Y`,
            direction: "neutral",
          }}
          isLoading={isLoading}
        />
        <StatCard
          label="Total Collected"
          value={formatInrAmount(stats.totalCollected)}
          icon={<CreditCard className="size-5" />}
          tone="success"
          isLoading={isLoading}
        />
        <StatCard
          label="Total Balance Due"
          value={formatInrAmount(stats.totalBalance)}
          icon={<CalendarClock className="size-5" />}
          tone={stats.totalBalance > 0 ? "warning" : "default"}
          isLoading={isLoading}
        />
        <StatCard
          label="Payments Logged"
          value={payments.length}
          icon={<Receipt className="size-5" />}
          tone="primary"
          isLoading={isLoading}
        />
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
          placeholder="Search client, phone, ID..."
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
            viewLabel="View Bills & Payments"
            onView={() => setDrawerClientId(row.client.id)}
            actions={[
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
                id: "edit-billing",
                label: "Edit Plan & Billing",
                icon: <Pencil className="size-4" />,
                onClick: () => setEditingClient(row.client),
              },
              {
                id: "new-bill",
                label: "Create New Bill",
                icon: <Plus className="size-4" />,
                onClick: () => setCreatingBillClient(row.client),
              },
              {
                id: "open-lead",
                label: `Open Lead (${row.client.leadId})`,
                icon: <ExternalLink className="size-4" />,
                separatorBefore: true,
                onClick: () =>
                  router.push(
                    `/admin/leads?leadId=${row.client.leadId}` as Route,
                  ),
              },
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
        bills={bills}
        payments={payments}
        onRecordPayment={(client, bill) =>
          setPaymentDialogState({ client, billId: bill?.id })
        }
        onEditBilling={(client) => setEditingClient(client)}
        onCreateBill={(client) => setCreatingBillClient(client)}
        onViewBill={(bill, payment) => {
          if (drawerClient) {
            setReceiptState({
              client: drawerClient,
              bill,
              payment: payment ?? null,
            });
          }
        }}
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
        open={editingClient !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingClient(null);
          }
        }}
        title="Edit Client Billing"
        businessName={editingClient?.businessName ?? ""}
        contactLabel={
          editingClient
            ? `${editingClient.id} · ${editingClient.phone}`
            : ""
        }
        initialClient={editingClient}
        submitLabel="Update Billing"
        onSubmit={(values) => {
          if (editingClient) {
            updateClientBilling(editingClient.id, values);
          }
        }}
      />

      <ClientBillingSetupDialog
        open={creatingBillClient !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCreatingBillClient(null);
          }
        }}
        title="Create New Bill"
        businessName={creatingBillClient?.businessName ?? ""}
        contactLabel={
          creatingBillClient
            ? `${creatingBillClient.id} · ${creatingBillClient.phone}`
            : ""
        }
        initialClient={creatingBillClient}
        submitLabel="Create Bill"
        onSubmit={(values) => {
          if (creatingBillClient) {
            createBill(creatingBillClient.id, values);
          }
        }}
      />
    </div>
  );
}
