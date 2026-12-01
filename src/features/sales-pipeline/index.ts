import { createQueryKeys } from "@/lib/query-client";

export const pipelineKeys = createQueryKeys("sales-pipeline");

export * from "./types/pipeline.types";
export * from "./schemas/opportunity.schema";
export * from "./utils/pipeline.utils";
export { usePipeline } from "./hooks/usePipeline";
export {
  usePipelineFilters,
  DEFAULT_PIPELINE_FILTERS,
} from "./hooks/usePipelineFilters";
export {
  usePipelineAnalytics,
  DEFAULT_PIPELINE_ANALYTICS_FILTER,
} from "./hooks/usePipelineAnalytics";
export { PipelineStageBadge } from "./components/PipelineStageBadge";
export { PipelineValueCard } from "./components/PipelineValueCard";
export { PipelineOverview } from "./components/PipelineOverview";
export { PipelineFilters } from "./components/PipelineFilters";
export { PipelineLeadCard } from "./components/PipelineLeadCard";
export { PipelineColumn } from "./components/PipelineColumn";
export { PipelineBoard } from "./components/PipelineBoard";
export { PipelineTable } from "./components/PipelineTable";
export { OpportunityDetailsDrawer } from "./components/OpportunityDetailsDrawer";
export { OpportunityFormDialog } from "./components/OpportunityFormDialog";
export { StageTransitionDialog } from "./components/StageTransitionDialog";
export { PipelineAnalytics } from "./components/PipelineAnalytics";
export { SalesPipelineView } from "./components/SalesPipelineView";

