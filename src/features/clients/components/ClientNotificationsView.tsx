"use client";

import { useMemo, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Receipt,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import {
  FilterDropdown,
  type FilterOption,
} from "@/components/common/filter-dropdown";
import { PageHeader } from "@/components/common/page-header";
import { SearchInput } from "@/components/common/search-input";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { ResponsiveGrid } from "@/components/layout/responsive-grid";
import { Toolbar } from "@/components/layout/toolbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import type {
  ClientNotificationItem,
  ClientNotificationUrgency,
  ClientRecord,
  RenewalAlertWindow,
} from "../types/client.types";
import { formatInrAmount } from "../utils/client.utils";
import { CompleteRenewalDialog } from "./CompleteRenewalDialog";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

type AlertTab = "all" | "renewals" | "installments" | "overdue";

const URGENCY_TONE: Record<ClientNotificationUrgency, StatusTone> = {
  OVERDUE: "danger",
  DUE_TODAY: "warning",
  UPCOMING: "info",
};

const WINDOW_LABELS: Record<RenewalAlertWindow, string> = {
  OVERDUE: "After Expiry / Overdue",
  DUE_TODAY: "Due Today",
  "7_DAYS": "7-Day Alert",
  "15_DAYS": "15-Day Alert",
  "30_DAYS": "30-Day Alert",
  UPCOMING: "Upcoming",
};

function formatDaysLabel(daysUntilDue: number): string {
  if (daysUntilDue < 0) {
    const abs = Math.abs(daysUntilDue);
    return `${abs} day${abs === 1 ? "" : "s"} overdue`;
  }
  if (daysUntilDue === 0) {
    return "Due today";
  }
  return `In ${daysUntilDue} day${daysUntilDue === 1 ? "" : "s"}`;
}

export function ClientNotificationsView() {
  const {
    clients,
    bills,
    notifications,
    recordPayment,
    markBillPaid,
    completeRenewal,
    acknowledgeNotification,
    sendReminderToBell,
  } = useClientsManagement();

  const [activeTab, setActiveTab] = useState<AlertTab>("all");
  const [search, setSearch] = useState("");
  const [selectedWindows, setSelectedWindows] = useState<RenewalAlertWindow[]>(
    [],
  );
  const [paymentDialogState, setPaymentDialogState] = useState<{
    readonly client: ClientRecord;
    readonly billId?: string;
  } | null>(null);
  const [renewClient, setRenewClient] = useState<ClientRecord | null>(null);
  const [confirmPaidNotif, setConfirmPaidNotif] =
    useState<ClientNotificationItem | null>(null);

  const stats = useMemo(() => {
    const active = notifications.filter((n) => !n.acknowledged);
    return {
      total: active.length,
      renewals: active.filter((n) => n.kind === "RENEWAL_EXPIRY").length,
      installments: active.filter((n) => n.kind === "PAYMENT_DUE").length,
      overdue: active.filter((n) => n.urgency === "OVERDUE").length,
    };
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((item) => {
      if (item.acknowledged) return false;
      if (activeTab === "renewals" && item.kind !== "RENEWAL_EXPIRY")
        return false;
      if (activeTab === "installments" && item.kind !== "PAYMENT_DUE")
        return false;
      if (activeTab === "overdue" && item.urgency !== "OVERDUE") return false;
      if (
        selectedWindows.length > 0 &&
        !selectedWindows.includes(item.alertWindow)
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          item.businessName,
          item.contactPerson,
          item.phone,
          item.title,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [activeTab, notifications, search, selectedWindows]);

  const windowOptions = useMemo<readonly FilterOption<RenewalAlertWindow>[]>(
    () =>
      (
        [
          "OVERDUE",
          "DUE_TODAY",
          "7_DAYS",
          "15_DAYS",
          "30_DAYS",
          "UPCOMING",
        ] as const
      ).map((w) => ({
        value: w,
        label: WINDOW_LABELS[w],
        count: notifications.filter(
          (n) => !n.acknowledged && n.alertWindow === w,
        ).length,
      })),
    [notifications],
  );

  const hasFilters = search.trim().length > 0 || selectedWindows.length > 0;

  const tabs: ReadonlyArray<{
    readonly id: AlertTab;
    readonly label: string;
    readonly count: number;
  }> = [
    { id: "all", label: "All Alerts", count: stats.total },
    {
      id: "renewals",
      label: "Yearly Renewals (30/15/7d)",
      count: stats.renewals,
    },
    { id: "installments", label: "Payment Dues", count: stats.installments },
    { id: "overdue", label: "Overdue", count: stats.overdue },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Renewal & Payment Alerts"
        badge={
          <StatusBadge tone={stats.overdue > 0 ? "danger" : "info"} size="sm">
            {stats.total} Active
          </StatusBadge>
        }
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Client Management", href: "/admin/clients" },
          { label: "Renewal & Due Alerts" },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={"/admin/clients/billing" as Route} />}
            className="h-9 gap-1.5 bg-surface shadow-xs"
          >
            <Receipt className="size-3.5" aria-hidden="true" />
            <span>Payment Dashboard</span>
          </Button>
        }
      />

      <ResponsiveGrid columns={4} gap="md">
        <StatCard
          label="Active Alerts"
          value={stats.total}
          icon={<BellRing className="size-5" />}
          tone="primary"
        />
        <StatCard
          label="Yearly Renewal Alerts"
          value={stats.renewals}
          icon={<RefreshCw className="size-5" />}
          tone="success"
        />
        <StatCard
          label="Installment / Invoice Dues"
          value={stats.installments}
          icon={<CalendarClock className="size-5" />}
          tone="default"
        />
        <StatCard
          label="Overdue"
          value={stats.overdue}
          icon={<AlertTriangle className="size-5" />}
          tone={stats.overdue > 0 ? "danger" : "default"}
        />
      </ResponsiveGrid>

      <div
        role="tablist"
        aria-label="Billing notification filters"
        className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary/30 bg-primary/10 text-primary shadow-xs"
                  : "border-border bg-surface text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <Toolbar
        actions={
          hasFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setSelectedWindows([]);
              }}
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
          placeholder="Search client, alert, phone..."
          className="w-full sm:w-64"
        />
        <FilterDropdown
          label="Due Window"
          options={windowOptions}
          selectedValues={selectedWindows}
          onChange={setSelectedWindows}
        />
      </Toolbar>

      {filteredNotifications.length === 0 ? (
        <EmptyState
          icon={<BellRing className="size-5" />}
          title="No pending renewal or payment alerts"
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredNotifications.map((item) => {
            const client =
              clients.find((c) => c.id === item.clientId) ?? null;

            return (
              <Card
                key={item.id}
                className="border border-border bg-card shadow-card ring-0"
              >
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge
                          tone={
                            item.kind === "RENEWAL_EXPIRY"
                              ? "default"
                              : "info"
                          }
                          size="sm"
                        >
                          {item.kind === "RENEWAL_EXPIRY"
                            ? "Yearly Renewal"
                            : "Payment Due"}
                        </StatusBadge>
                        <StatusBadge
                          tone={URGENCY_TONE[item.urgency]}
                          size="sm"
                          dot
                        >
                          {WINDOW_LABELS[item.alertWindow]} ·{" "}
                          {formatDaysLabel(item.daysUntilDue)}
                        </StatusBadge>
                      </div>
                      <p className="truncate font-semibold text-foreground">
                        {item.businessName}
                      </p>
                      <p className="text-xs text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.contactPerson} · {item.phone}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-heading text-base font-semibold text-foreground tabular-nums">
                        {formatInrAmount(item.balanceInr)}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Due {formatDate(item.dueDate, "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                    {item.kind === "RENEWAL_EXPIRY" && client ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setRenewClient(client)}
                        className="h-8 gap-1.5 text-xs"
                      >
                        <RefreshCw className="size-3.5" />
                        <span>Renew Now</span>
                      </Button>
                    ) : null}

                    {item.kind === "PAYMENT_DUE" && client && item.billId ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            setPaymentDialogState({
                              client,
                              billId: item.billId,
                            })
                          }
                          className="h-8 gap-1.5 text-xs"
                        >
                          <CreditCard className="size-3.5" />
                          <span>Pay</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmPaidNotif(item)}
                          className="h-8 gap-1.5 bg-surface text-xs"
                        >
                          <CheckCircle2 className="size-3.5" />
                          <span>Mark Paid</span>
                        </Button>
                      </>
                    ) : null}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => sendReminderToBell(item)}
                      className="h-8 gap-1.5 bg-surface text-xs"
                    >
                      <Bell className="size-3.5" />
                      <span>Notify Bell</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false}
                      render={
                        <Link
                          href={`/admin/clients/${item.clientId}` as Route}
                        />
                      }
                      className="h-8 gap-1 bg-surface text-xs"
                    >
                      <ExternalLink className="size-3" />
                      <span>Profile</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => acknowledgeNotification(item.id)}
                      className="ml-auto h-8 gap-1 text-xs text-muted-foreground"
                    >
                      <Check className="size-3.5" />
                      <span>Dismiss</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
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
        onSubmit={recordPayment}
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
        open={confirmPaidNotif !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmPaidNotif(null);
        }}
        title="Confirm Full Payment"
        description={
          confirmPaidNotif
            ? `Mark ${confirmPaidNotif.title} (${formatInrAmount(confirmPaidNotif.balanceInr)}) paid in full?`
            : undefined
        }
        confirmLabel="Confirm Settlement"
        onConfirm={() => {
          if (confirmPaidNotif?.billId) {
            markBillPaid(confirmPaidNotif.billId);
          }
        }}
      />
    </div>
  );
}
