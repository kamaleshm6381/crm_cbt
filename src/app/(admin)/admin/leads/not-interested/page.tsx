import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { LeadsManagementView } from "@/features/leads/components/LeadsManagementView";

export const metadata: Metadata = {
  title: "Not Interested",
};

function NotInterestedPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={5} className="xl:grid-cols-5" />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading not interested leads..."
      />
    </div>
  );
}

export default function AdminNotInterestedPage() {
  return (
    <Suspense fallback={<NotInterestedPageFallback />}>
      <LeadsManagementView
        initialStatuses={["NOT_INTERESTED", "IN_FUTURE"]}
        viewTitle="Not Interested"
        viewDescription="Review disqualified, not interested, and future-prospect (In Future) leads to analyze drop-off reasons and plan re-engagement."
        breadcrumbLabel="Not Interested"
      />
    </Suspense>
  );
}
