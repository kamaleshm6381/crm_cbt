import { createQueryKeys } from "@/lib/query-client";

export const employeesKeys = createQueryKeys("employees");

export * from "./types/employee.types";
export * from "./schemas/employee.schema";
export * from "./utils/employee.utils";
export { useEmployees } from "./hooks/useEmployees";
export {
  useEmployeeFilters,
  DEFAULT_EMPLOYEE_FILTERS,
} from "./hooks/useEmployeeFilters";
export {
  useEmployeePerformance,
  DEFAULT_EMPLOYEE_PERFORMANCE_FILTER,
} from "./hooks/useEmployeePerformance";
export {
  EmployeeStatusBadge,
  EmployeeActivityKindBadge,
} from "./components/EmployeeStatusBadge";
export { EmployeeOverview } from "./components/EmployeeOverview";
export { EmployeeFilters } from "./components/EmployeeFilters";
export { EmployeeTable } from "./components/EmployeeTable";
export { EmployeeFormDialog } from "./components/EmployeeFormDialog";
export { EmployeeDetailsDrawer } from "./components/EmployeeDetailsDrawer";
export { EmployeePerformance } from "./components/EmployeePerformance";
export { EmployeeTargets } from "./components/EmployeeTargets";
export { EmployeesManagementView } from "./components/EmployeesManagementView";
