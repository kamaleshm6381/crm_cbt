import type { Metadata } from "next";
import { UsersAndEmployeesView } from "@/features/employees/components/UsersAndEmployeesView";

export const metadata: Metadata = {
  title: "Users & Employees",
};

export default function AdminEmployeesPage() {
  return <UsersAndEmployeesView />;
}
