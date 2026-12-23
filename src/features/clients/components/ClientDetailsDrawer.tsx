"use client";

import type { Route } from "next";
import Link from "next/link";
import { Building2, ExternalLink, MapPin } from "lucide-react";
import {
  CopyablePhoneLink,
  EntityDetailsBody,
  EntityDetailsDialog,
  EntityDetailsHeader,
} from "@/components/common/entity-details-dialog";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StatusTone } from "@/types";
import type {
  BillPaymentStatus,
  ClientBillRecord,
  ClientPaymentRecord,
  ClientRecord,
} from "../types/client.types";
import { ClientProfileTabs } from "./ClientProfileTabs";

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
  readonly bills?: readonly ClientBillRecord[];
  readonly payments?: readonly ClientPaymentRecord[];
  readonly onRecordPayment?: (
    client: ClientRecord,
    bill?: ClientBillRecord,
  ) => void;
  readonly onEditBilling?: (client: ClientRecord) => void;
  readonly onCreateBill?: (client: ClientRecord) => void;
  readonly onViewBill?: (
    bill: ClientBillRecord,
    payment?: ClientPaymentRecord | null,
  ) => void;
}

export function ClientDetailsDrawer({
  open,
  onOpenChange,
  client,
}: ClientDetailsDrawerProps) {
  return (
    <EntityDetailsDialog
      open={open && client !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onOpenChange(false);
        }
      }}
    >
      {client ? (
        <>
          <EntityDetailsHeader
            avatarSeed={client.id}
            avatarText={client.businessName}
            badges={
              <>
                <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                  {client.id}
                </span>
                <StatusBadge
                  tone={client.billingCycle === "YEARLY" ? "default" : "info"}
                  size="sm"
                >
                  {client.billingCycle === "YEARLY" ? "Yearly Plan" : "Monthly Plan"}
                </StatusBadge>
                <StatusBadge
                  tone={STATUS_TONE[client.paymentStatus]}
                  size="sm"
                  dot
                >
                  {client.paymentStatus}
                </StatusBadge>
                {client.businessCategory ? (
                  <Badge
                    variant="outline"
                    className="rounded-full bg-surface text-[11px] font-normal text-muted-foreground"
                  >
                    {client.businessCategory}
                  </Badge>
                ) : null}
              </>
            }
            title={client.businessName}
            subtitle={
              <>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="size-3 text-muted-foreground/80" />
                  {client.contactPerson}
                </span>
                <span aria-hidden="true">·</span>
                <CopyablePhoneLink phone={client.phone} size="sm" />
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3 text-muted-foreground/80" />
                  {client.locationLabel}
                </span>
              </>
            }
            actions={
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link href={`/admin/clients/${client.id}` as Route} />
                }
                onClick={() => onOpenChange(false)}
                className="h-9 gap-1.5 rounded-xl bg-surface text-xs"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                <span>Open Full Profile Page</span>
              </Button>
            }
          />

          <EntityDetailsBody>
            <ClientProfileTabs key={client.id} client={client} />
          </EntityDetailsBody>
        </>
      ) : null}
    </EntityDetailsDialog>
  );
}
