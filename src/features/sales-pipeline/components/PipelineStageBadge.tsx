import { Lock } from "lucide-react";
import { StatusBadge } from "@/components/common/status-badge";
import type { SalesPipelineStage } from "../types/pipeline.types";
import { PIPELINE_STAGE_CONFIG } from "../utils/pipeline.utils";

export interface PipelineStageBadgeProps {
  readonly stage: SalesPipelineStage;
  readonly size?: "sm" | "md";
  readonly showTerminalLock?: boolean;
}

export function PipelineStageBadge({
  stage,
  size = "sm",
  showTerminalLock = false,
}: PipelineStageBadgeProps) {
  const cfg = PIPELINE_STAGE_CONFIG[stage];

  return (
    <StatusBadge
      tone={cfg.tone}
      size={size}
      dot={!cfg.isTerminal || !showTerminalLock}
      icon={
        showTerminalLock && cfg.isTerminal ? (
          <Lock className="size-3" aria-hidden="true" />
        ) : undefined
      }
    >
      {cfg.label}
    </StatusBadge>
  );
}

