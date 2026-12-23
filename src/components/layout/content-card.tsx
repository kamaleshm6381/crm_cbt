import type { ReactNode } from "react";
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface ContentCardProps {
  readonly title?: string;
  readonly description?: string;
  readonly actions?: ReactNode;
  readonly footer?: ReactNode;
  readonly children: ReactNode;
  readonly noPadding?: boolean;
  readonly className?: string;
  readonly contentClassName?: string;
}

export function ContentCard({
  title,
  actions,
  footer,
  children,
  noPadding = false,
  className,
  contentClassName,
}: ContentCardProps) {
  const hasHeader = Boolean(title || actions);

  return (
    <Card
      className={cn(
        "rounded-2xl border border-border/80 bg-card shadow-card ring-0",
        className,
      )}
    >
      {hasHeader ? (
        <CardHeader className="border-b border-border/60 pb-3.5">
          {title ? (
            <CardTitle className="font-heading text-base font-semibold tracking-tight text-foreground">
              {title}
            </CardTitle>
          ) : null}
          {actions ? <CardAction>{actions}</CardAction> : null}
        </CardHeader>
      ) : null}
      <CardContent className={cn(noPadding && "p-0", contentClassName)}>
        {children}
      </CardContent>
      {footer ? (
        <CardFooter className="border-t border-border/80 bg-surface-subtle/60">
          {footer}
        </CardFooter>
      ) : null}
    </Card>
  );
}

