import type { Metadata } from "next";
import { AdminDashboardView } from "@/features/dashboard/components/AdminDashboardView";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default function AdminDashboardPage() {
  return <AdminDashboardView />;
}
