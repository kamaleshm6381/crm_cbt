import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { FollowUpsManagementView } from "@/features/follow-ups/components/FollowUpsManagementView";

export const metadata: Metadata = {
  title: "Follow-up Management",
};

function FollowUpsPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={6} className="xl:grid-cols-6" />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading follow-up schedule..."
      />
    </div>
  );
}

export default function AdminFollowUpsPage() {
  return (
    <Suspense fallback={<FollowUpsPageFallback />}>
      <FollowUpsManagementView />
    </Suspense>
  );
}

