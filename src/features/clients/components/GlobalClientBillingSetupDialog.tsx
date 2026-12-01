"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import { useClientConversionStore } from "../stores/client-conversion-store";
import { ClientBillingSetupDialog } from "./ClientBillingSetupDialog";

function ActiveClientBillingSetupDialog({
  pendingLead,
}: {
  readonly pendingLead: LeadRecord;
}) {
  const router = useRouter();
  const closeBillingSetup = useClientConversionStore(
    (state) => state.closeBillingSetup,
  );
  const {
    clients,
    ensureClientForConvertedLead,
    saveClientBillingFromLead,
  } = useClientsManagement();

  const existingClient =
    clients.find((c) => c.leadId === pendingLead.id) ?? null;

  return (
    <ClientBillingSetupDialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          ensureClientForConvertedLead(pendingLead);
          closeBillingSetup();
        }
      }}
      title="Client Billing Setup"
      businessName={pendingLead.businessName}
      contactLabel={`${pendingLead.id} · ${pendingLead.phone}`}
      initialClient={existingClient}
      submitLabel="Save Billing Setup"
      secondarySubmitLabel="Save & Open Clients"
      onSubmit={(values, goToClients) => {
        saveClientBillingFromLead(pendingLead, values);
        closeBillingSetup();
        if (goToClients) {
          router.push("/admin/clients" as Route);
        }
      }}
    />
  );
}

export function GlobalClientBillingSetupDialog() {
  const pendingLead = useClientConversionStore(
    (state) => state.pendingConvertedLead,
  );

  if (!pendingLead) {
    return null;
  }

  return <ActiveClientBillingSetupDialog pendingLead={pendingLead} />;
}
