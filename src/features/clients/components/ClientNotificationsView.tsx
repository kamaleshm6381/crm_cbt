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
  Receipt,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import type {
  ClientNotificationUrgency,
  ClientRecord,
} from "../types/client.types";
import { formatInrAmount } from "../utils/client.utils";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

type AlertTab = "all" | "monthly" | "yearly" | "overdue";

const URGENCY_TONE: Record<ClientNotificationUrgency, StatusTone> = {
  OVERDUE: "danger",
  DUE_TODAY: "warning",
  UPCOMING: "info",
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
    acknowledgeNotification,
    sendReminderToBell,
  } = useClientsManagement();

  const [activeTab, setActiveTab] = useState<AlertTab>("all");
  const [paymentDialogState, setPaymentDialogState] = useState<{
    readonly client: ClientRecord;
    readonly billId?: string;
  } | null>(null);

  const stats = useMemo(() => {
    const active = notifications.filter((n) => !n.acknowledged);
    return {
      total: active.length,
      monthly: active.filter((n) => n.billingCycle === "MONTHLY").length,
      yearly: active.filter((n) => n.billingCycle === "YEARLY").length,
      overdue: active.filter((n) => n.urgency === "OVERDUE").length,
    };
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (item.acknowledged) {
        return false;
      }
      if (activeTab === "monthly") {
        return item.billingCycle === "MONTHLY";
      }
      if (activeTab === "yearly") {
        return item.billingCycle === "YEARLY";
      }
      if (activeTab === "overdue") {
        return item.urgency === "OVERDUE";
      }
      return true;
    });
  }, [activeTab, notifications]);

  const tabs: ReadonlyArray<{
    readonly id: AlertTab;
    readonly label: string;
    readonly count: number;
  }> = [
    { id: "all", label: "All Alerts", count: stats.total },
    { id: "monthly", label: "Monthly", count: stats.monthly },
    { id: "yearly", label: "Yearly", count: stats.yearly },
    { id: "overdue", label: "Overdue", count: stats.overdue },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly & Yearly Alerts"
        badge={
          <StatusBadge tone={stats.overdue > 0 ? "danger" : "info"} size="sm">
            {stats.total} Active
          </StatusBadge>
        }
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Client Management", href: "/admin/clients" },
          { label: "Monthly & Yearly Alerts" },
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
            <span>Billing & Invoices</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Alerts"
          value={stats.total}
          icon={<BellRing className="size-5" />}
          tone="primary"
        />
        <StatCard
          label="Monthly Reminders"
          value={stats.monthly}
          icon={<CalendarClock className="size-5" />}
          tone="default"
        />
        <StatCard
          label="Yearly Reminders"
          value={stats.yearly}
          icon={<CalendarClock className="size-5" />}
          tone="success"
        />
        <StatCard
          label="Overdue"
          value={stats.overdue}
          icon={<AlertTriangle className="size-5" />}
          tone={stats.overdue > 0 ? "danger" : "default"}
        />
      </div>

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

      {filteredNotifications.length === 0 ? (
        <EmptyState
          icon={<BellRing className="size-5" />}
          title="No pending billing alerts"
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
                            item.billingCycle === "YEARLY" ? "default" : "info"
                          }
                          size="sm"
                        >
                          {item.billingCycle === "YEARLY" ? "Yearly" : "Monthly"}
                        </StatusBadge>
                        <StatusBadge
                          tone={URGENCY_TONE[item.urgency]}
                          size="sm"
                          dot
                        >
                          {formatDaysLabel(item.daysUntilDue)}
                        </StatusBadge>
                      </div>
                      <p className="truncate font-medium text-foreground">
                        {item.businessName}
                      </p>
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
                    {client && item.billId ? (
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
                    ) : null}
                    {item.billId ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => markBillPaid(item.billId!)}
                        className="h-8 gap-1.5 bg-surface text-xs"
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>Mark Paid</span>
                      </Button>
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
          recordPayment(clientId, values);
        }}
      />
    </div>
  );
}
