"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import type { LeadRecord } from "@/features/leads/types/lead.types";
import { useClientsManagement } from "../hooks/useClientsManagement";
import { useClientConversionStore } from "../stores/client-conversion-store";
import { formatQuotationNumber } from "../utils/client.utils";
import { ContractConversionDialog } from "./ContractConversionDialog";

function ActiveClientContractDialog({
  pendingLead,
  existingClientId,
}: {
  readonly pendingLead: LeadRecord | null;
  readonly existingClientId: string | null;
}) {
  const router = useRouter();
  const closeBillingSetup = useClientConversionStore(
    (state) => state.closeBillingSetup,
  );
  const {
    clients,
    contracts,
    createContractWithSchedule,
  } = useClientsManagement();

  const existingClient = existingClientId
    ? (clients.find((c) => c.id === existingClientId) ?? null)
    : pendingLead
      ? (clients.find((c) => c.leadId === pendingLead.id) ?? null)
      : null;

  const defaultQuotationNo = formatQuotationNumber(contracts);
  const isNewContractOnExistingClient = Boolean(
    existingClientId && existingClient,
  );

  return (
    <ContractConversionDialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          closeBillingSetup();
        }
      }}
      title={
        isNewContractOnExistingClient
          ? `New Quotation & Contract · ${existingClient?.businessName ?? ""}`
          : "Client Conversion & Contract Setup"
      }
      lead={pendingLead}
      existingClient={existingClient}
      defaultQuotationNumber={defaultQuotationNo}
      showArchivePreviousOption={isNewContractOnExistingClient}
      submitLabel={
        isNewContractOnExistingClient
          ? "Create Contract & Schedule"
          : "Convert & Save Contract"
      }
      secondarySubmitLabel="Save & Open Client Profile"
      onSubmit={({
        values,
        lineItems,
        stagesDraft,
        archivePreviousContract,
        goToClients,
      }) => {
        const res = createContractWithSchedule({
          lead: pendingLead,
          clientId: existingClient?.id ?? existingClientId,
          values,
          lineItems,
          stagesDraft,
          archivePreviousContract,
        });
        if (!res.ok) {
          return res;
        }
        closeBillingSetup();
        if (goToClients && res.clientId) {
          router.push(`/admin/clients/${res.clientId}` as Route);
        }
        return res;
      }}
    />
  );
}

export function GlobalClientBillingSetupDialog() {
  const pendingLead = useClientConversionStore(
    (state) => state.pendingConvertedLead,
  );
  const existingClientId = useClientConversionStore(
    (state) => state.existingClientIdForContract,
  );

  if (!pendingLead && !existingClientId) {
    return null;
  }

  return (
    <ActiveClientContractDialog
      pendingLead={pendingLead}
      existingClientId={existingClientId}
    />
  );
}
