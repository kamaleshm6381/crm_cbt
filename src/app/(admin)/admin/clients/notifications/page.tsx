import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { ClientNotificationsView } from "@/features/clients/components/ClientNotificationsView";

export const metadata: Metadata = {
  title: "Monthly & Yearly Alerts",
};

function ClientNotificationsFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={4} />
      <LoadingState
        variant="list"
        count={4}
        label="Loading billing alerts..."
      />
    </div>
  );
}

export default function AdminClientNotificationsPage() {
  return (
    <Suspense fallback={<ClientNotificationsFallback />}>
      <ClientNotificationsView />
    </Suspense>
  );
}
