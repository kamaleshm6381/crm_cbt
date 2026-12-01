import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { ClientsManagementView } from "@/features/clients/components/ClientsManagementView";

export const metadata: Metadata = {
  title: "All Clients",
};

function ClientsPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={4} />
      <LoadingState
        variant="table"
        count={6}
        columns={6}
        label="Loading clients..."
      />
    </div>
  );
}

export default function AdminClientsPage() {
  return (
    <Suspense fallback={<ClientsPageFallback />}>
      <ClientsManagementView />
    </Suspense>
  );
}
