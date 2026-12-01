import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { LeadsManagementView } from "@/features/leads/components/LeadsManagementView";

export const metadata: Metadata = {
  title: "All Leads",
};

function LeadsPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={5} className="xl:grid-cols-5" />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading all leads..."
      />
    </div>
  );
}

export default function AdminLeadsPage() {
  return (
    <Suspense fallback={<LeadsPageFallback />}>
      <LeadsManagementView
        viewTitle="All Leads"
        viewDescription="Centralized repository of all business leads across every stage and status."
        breadcrumbLabel="All Leads"
      />
    </Suspense>
  );
}

