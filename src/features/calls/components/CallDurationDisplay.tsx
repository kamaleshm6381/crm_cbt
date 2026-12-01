import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCallDurationLabel } from "../utils/call-history.utils";

export interface CallDurationDisplayProps {
  readonly minutes: number;
  readonly showIcon?: boolean;
  readonly className?: string;
}

export function CallDurationDisplay({
  minutes,
  showIcon = true,
  className,
}: CallDurationDisplayProps) {
  const label = formatCallDurationLabel(minutes);
  const bucketTone =
    minutes <= 3
      ? "text-muted-foreground"
      : minutes >= 15
        ? "font-medium text-success"
        : "text-foreground";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap text-sm tabular-nums",
        bucketTone,
        className,
      )}
    >
      {showIcon ? (
        <Clock className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
      ) : null}
      <span>{label}</span>
    </span>
  );
}

