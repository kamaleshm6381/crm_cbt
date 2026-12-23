import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { DeletedLeadsView } from "@/features/leads/components/DeletedLeadsView";

export const metadata: Metadata = {
  title: "Deleted History (7 Days)",
};

function DeletedLeadsFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={4} />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading deleted lead history..."
      />
    </div>
  );
}

export default function AdminDeletedLeadsPage() {
  return (
    <Suspense fallback={<DeletedLeadsFallback />}>
      <DeletedLeadsView />
    </Suspense>
  );
}
