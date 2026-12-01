import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { CallHistoryView } from "@/features/calls/components/CallHistoryView";

export const metadata: Metadata = {
  title: "Call History",
};

function CallHistoryPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={6} className="xl:grid-cols-6" />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading call history..."
      />
    </div>
  );
}

export default function AdminCallHistoryPage() {
  return (
    <Suspense fallback={<CallHistoryPageFallback />}>
      <CallHistoryView />
    </Suspense>
  );
}

