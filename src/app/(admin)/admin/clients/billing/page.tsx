import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { ClientBillingView } from "@/features/clients/components/ClientBillingView";

export const metadata: Metadata = {
  title: "Billing & Invoices",
};

function ClientBillingFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={4} />
      <LoadingState
        variant="table"
        count={6}
        columns={6}
        label="Loading client billing..."
      />
    </div>
  );
}

export default function AdminClientBillingPage() {
  return (
    <Suspense fallback={<ClientBillingFallback />}>
      <ClientBillingView />
    </Suspense>
  );
}
