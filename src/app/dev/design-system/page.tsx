import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContainer, PageHeader, StatusBadge } from "@/components/common";
import { DesignSystemShowcase } from "./_components/design-system-showcase";

export const metadata: Metadata = {
  title: "Design System Showcase",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemDemoPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <PageContainer maxWidth="xl" spacing="default">
      <PageHeader
        eyebrow="Development Only"
        title="Code Blaza Design System"
        badge={<StatusBadge tone="info" dot>Dev Preview</StatusBadge>}
        description="Interactive showcase for verifying shared tokens, layout primitives, forms, dialogs, and data tables."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Dev" },
          { label: "Design System" },
        ]}
      />
      <DesignSystemShowcase />
    </PageContainer>
  );
}

