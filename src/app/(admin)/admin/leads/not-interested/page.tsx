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
      <LoadingState variant="card" count={4} />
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
        initialStatuses={["NOT_INTERESTED"]}
        viewTitle="Not Interested"
        breadcrumbLabel="Not Interested"
      />
    </Suspense>
  );
}
