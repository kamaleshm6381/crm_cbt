import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { CallHistoryView } from "@/features/calls/components/CallHistoryView";

export const metadata: Metadata = {
  title: "Call Management",
};

function CallManagementPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={6} className="xl:grid-cols-6" />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading call management logs..."
      />
    </div>
  );
}

export default function AdminCallManagementPage() {
  return (
    <Suspense fallback={<CallManagementPageFallback />}>
      <CallHistoryView
        title="Call Management"
        eyebrow="Sales & Lead Management"
        breadcrumbLabel="Call Management"
        onlyNewLeads
      />
    </Suspense>
  );
}
