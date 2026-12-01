import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingState } from "@/components/common/loading-state";
import { EmployeesManagementView } from "@/features/employees/components/EmployeesManagementView";

export const metadata: Metadata = {
  title: "Employee Management",
};

function EmployeesPageFallback() {
  return (
    <div className="space-y-6">
      <LoadingState variant="card" count={5} className="xl:grid-cols-5" />
      <LoadingState
        variant="table"
        count={7}
        columns={6}
        label="Loading employee directory..."
      />
    </div>
  );
}

export default function AdminEmployeesPage() {
  return (
    <Suspense fallback={<EmployeesPageFallback />}>
      <EmployeesManagementView />
    </Suspense>
  );
}

