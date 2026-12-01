import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { LeadsManagementView } from "@/features/leads/components/LeadsManagementView";

export const metadata: Metadata = {
  title: "Invalid Leads",
};

function InvalidLeadsPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={5} className="xl:grid-cols-5" />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading invalid leads..."
      />
    </div>
  );
}

export default function AdminInvalidLeadsPage() {
  return (
    <Suspense fallback={<InvalidLeadsPageFallback />}>
      <LeadsManagementView
        initialStatuses={["WRONG_NUMBER"]}
        viewTitle="Invalid Leads"
        viewDescription="Audit and clean leads with disconnected phone numbers, invalid contacts, or wrong numbers."
        breadcrumbLabel="Invalid Leads"
      />
    </Suspense>
  );
}
