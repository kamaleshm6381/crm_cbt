import type { ReactNode } from "react";
import { AppShell, PageContainer } from "@/components/layout";

export default function EmployeeLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <AppShell>
      <PageContainer>{children}</PageContainer>
    </AppShell>
  );
}

