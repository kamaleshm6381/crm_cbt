import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { AdminDashboardView } from "@/features/dashboard/components/AdminDashboardView";

export const metadata: Metadata = {
  title: "Dashboard",
};

function DashboardPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={4} />
      <LoadingState
        variant="table"
        count={6}
        columns={5}
        label="Loading dashboard..."
      />
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardPageFallback />}>
      <AdminDashboardView />
    </Suspense>
  );
}


