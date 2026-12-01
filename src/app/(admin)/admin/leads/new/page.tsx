import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { NewLeadFormView } from "@/features/leads/components/NewLeadFormView";

export const metadata: Metadata = {
  title: "New Lead",
};

function NewLeadPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState
        variant="card"
        count={2}
        label="Loading lead registration form..."
      />
    </div>
  );
}

export default function AdminNewLeadsPage() {
  return (
    <Suspense fallback={<NewLeadPageFallback />}>
      <NewLeadFormView />
    </Suspense>
  );
}
