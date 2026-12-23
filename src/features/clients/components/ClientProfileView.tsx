"use client";

import type { Route } from "next";
import Link from "next/link";
import { ArrowLeft, Building2, Phone } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import type { StatusTone } from "@/types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import type { BillPaymentStatus } from "../types/client.types";
import { ClientProfileTabs } from "./ClientProfileTabs";

const STATUS_TONE: Record<BillPaymentStatus, StatusTone> = {
  PAID: "success",
  PARTIAL: "info",
  PENDING: "warning",
  OVERDUE: "danger",
};

export function ClientProfileView({
  clientId,
}: {
  readonly clientId: string;
}) {
  const { clients } = useClientsManagement();
  const client = clients.find((c) => c.id === clientId) ?? null;

  if (!client) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Client Profile"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Client Management", href: "/admin/clients" },
            { label: clientId },
          ]}
        />
        <EmptyState
          icon={<Building2 className="size-5" />}
          title={`Client "${clientId}" not found`}
          description="Return to All Clients to select an active client account."
          action={
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={"/admin/clients" as Route} />}
            >
              Back to All Clients
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={client.businessName}
        badge={
          <div className="flex items-center gap-1.5">
            <StatusBadge
              tone={client.billingCycle === "YEARLY" ? "default" : "info"}
              size="sm"
            >
              {client.billingCycle === "YEARLY" ? "Yearly" : "Monthly"}
            </StatusBadge>
            <StatusBadge
              tone={STATUS_TONE[client.paymentStatus]}
              size="sm"
              dot
            >
              {client.paymentStatus}
            </StatusBadge>
          </div>
        }
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Client Management", href: "/admin/clients" },
          { label: client.businessName },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
              <Phone className="size-3.5" />
              {client.phone}
            </span>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href={"/admin/clients" as Route} />}
              className="h-9 gap-1.5 bg-surface shadow-xs"
            >
              <ArrowLeft className="size-3.5" />
              <span>All Clients</span>
            </Button>
          </div>
        }
      />

      <ClientProfileTabs client={client} />
    </div>
  );
}
