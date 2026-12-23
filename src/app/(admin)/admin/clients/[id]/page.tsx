import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { ClientProfileView } from "@/features/clients/components/ClientProfileView";

export const metadata: Metadata = {
  title: "Client Profile",
};

async function ClientProfileLoader({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  const { id } = await params;
  return <ClientProfileView clientId={decodeURIComponent(id)} />;
}

export default function AdminClientProfilePage({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <LoadingState variant="card" count={4} />
          <LoadingState
            variant="list"
            count={5}
            label="Loading client profile..."
          />
        </div>
      }
    >
      <ClientProfileLoader params={params} />
    </Suspense>
  );
}
