import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { LeadsManagementView } from "@/features/leads/components/LeadsManagementView";

export const metadata: Metadata = {
  title: "Converted",
};

function ConvertedLeadsPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={4} />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading converted leads..."
      />
    </div>
  );
}

export default function AdminConvertedLeadsPage() {
  return (
    <Suspense fallback={<ConvertedLeadsPageFallback />}>
      <LeadsManagementView
        initialStatuses={["CONVERTED"]}
        viewTitle="Converted"
        breadcrumbLabel="Converted"
      />
    </Suspense>
  );
}
