import { createQueryKeys } from "@/lib/query-client";

export const callsKeys = createQueryKeys("calls");

export * from "./types/call-history.types";
export * from "./schemas/call-history.schema";
export * from "./utils/call-history.utils";
export { useCallHistory } from "./hooks/useCallHistory";
export {
  useCallFilters,
  DEFAULT_CALL_HISTORY_FILTERS,
} from "./hooks/useCallFilters";
export {
  useCallAnalytics,
  DEFAULT_CALL_ANALYTICS_FILTER,
} from "./hooks/useCallAnalytics";
export {
  CallOutcomeBadge,
  CallFollowUpStatusBadge,
  CallMeetingStatusBadge,
} from "./components/CallOutcomeBadge";
export { CallDurationDisplay } from "./components/CallDurationDisplay";
export { CallHistoryOverview } from "./components/CallHistoryOverview";
export { CallHistoryFilters } from "./components/CallHistoryFilters";
export { CallHistoryTable } from "./components/CallHistoryTable";
export { CallDetailsDrawer } from "./components/CallDetailsDrawer";
export {
  CallOutcomeChart,
  CallChartTooltip,
} from "./components/CallOutcomeChart";
export { CallAnalytics } from "./components/CallAnalytics";
export { EmployeeCallPerformance } from "./components/EmployeeCallPerformance";
export { CallHistoryView } from "./components/CallHistoryView";
