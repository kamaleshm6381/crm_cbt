import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { LocationExplorerView } from "@/features/location-explorer/components/LocationExplorerView";

export const metadata: Metadata = {
  title: "Location Explorer",
};

function LocationExplorerFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={2} className="lg:grid-cols-2" />
      <LoadingState
        variant="list"
        count={6}
        label="Loading Location Explorer..."
      />
    </div>
  );
}

export default function AdminLocationExplorerPage() {
  return (
    <Suspense fallback={<LocationExplorerFallback />}>
      <LocationExplorerView />
    </Suspense>
  );
}
