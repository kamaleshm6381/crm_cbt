import { createQueryKeys } from "@/lib/query-client";

export const followUpsKeys = createQueryKeys("follow-ups");

export * from "./types/follow-up.types";
export * from "./schemas/follow-up.schema";
export * from "./utils/follow-up.utils";
export {
  useFollowUps,
  detectAndNotifyNewlyOverdueFollowUps,
} from "./hooks/useFollowUps";
export {
  useFollowUpFilters,
  DEFAULT_FOLLOW_UP_FILTERS,
} from "./hooks/useFollowUpFilters";
export { useFollowUpCalendar } from "./hooks/useFollowUpCalendar";
export { FollowUpStatusBadge } from "./components/FollowUpStatusBadge";
export { FollowUpPriorityBadge } from "./components/FollowUpPriorityBadge";
export { FollowUpOverview } from "./components/FollowUpOverview";
export { FollowUpFilters } from "./components/FollowUpFilters";
export { FollowUpTable } from "./components/FollowUpTable";
export {
  FollowUpFormDialog,
  type FollowUpDialogMode,
} from "./components/FollowUpFormDialog";
export { FollowUpDetailsDrawer } from "./components/FollowUpDetailsDrawer";
export { TodaysFollowUps } from "./components/TodaysFollowUps";
export { FollowUpCalendar } from "./components/FollowUpCalendar";
export { EmployeeFollowUpSummary } from "./components/EmployeeFollowUpSummary";
export { FollowUpsManagementView } from "./components/FollowUpsManagementView";
