import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";

export const metadata: Metadata = {
  title: "Admin Panel",
};

export default function AdminPanelLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return <AdminLayout>{children}</AdminLayout>;
}

