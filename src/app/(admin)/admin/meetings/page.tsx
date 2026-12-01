import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { LeadsManagementView } from "@/features/leads/components/LeadsManagementView";

export const metadata: Metadata = {
  title: "Meeting Scheduled",
};

function MeetingsPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={5} className="xl:grid-cols-5" />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading scheduled meetings..."
      />
    </div>
  );
}

export default function AdminMeetingsPage() {
  return (
    <Suspense fallback={<MeetingsPageFallback />}>
      <LeadsManagementView
        initialStatuses={["MEETING_SCHEDULED"]}
        viewTitle="Meeting Scheduled"
        viewDescription="Track and manage qualified leads with scheduled product demos and client discovery meetings."
        breadcrumbLabel="Meeting Scheduled"
      />
    </Suspense>
  );
}
