import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { LeadsManagementView } from "@/features/leads/components/LeadsManagementView";

export const metadata: Metadata = {
  title: "Future Leads",
};

function FutureLeadsPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={4} />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading future leads..."
      />
    </div>
  );
}

export default function AdminFutureLeadsPage() {
  return (
    <Suspense fallback={<FutureLeadsPageFallback />}>
      <LeadsManagementView
        initialStatuses={["IN_FUTURE"]}
        viewTitle="Future Leads"
        breadcrumbLabel="Future Leads"
      />
    </Suspense>
  );
}
