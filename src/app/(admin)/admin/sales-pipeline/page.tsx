import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { SalesPipelineView } from "@/features/sales-pipeline/components/SalesPipelineView";

export const metadata: Metadata = {
  title: "Sales Pipeline",
};

function SalesPipelinePageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={6} className="xl:grid-cols-6" />
      <LoadingState
        variant="table"
        count={8}
        columns={6}
        label="Loading sales pipeline..."
      />
    </div>
  );
}

export default function AdminSalesPipelinePage() {
  return (
    <Suspense fallback={<SalesPipelinePageFallback />}>
      <SalesPipelineView />
    </Suspense>
  );
}

