import type { ReactNode } from "react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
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
  description,
  actions,
  footer,
  children,
  noPadding = false,
  className,
  contentClassName,
}: ContentCardProps) {
  const hasHeader = Boolean(title || description || actions);

  return (
    <Card
      className={cn(
        "border border-border bg-card shadow-card ring-0",
        className,
      )}
    >
      {hasHeader ? (
        <CardHeader className="border-b border-border/80 pb-3">
          {title ? <CardTitle>{title}</CardTitle> : null}
          {description ? (
            <CardDescription>{description}</CardDescription>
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

