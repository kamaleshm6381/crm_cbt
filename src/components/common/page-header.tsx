import { Fragment, isValidElement, type ReactNode } from "react";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  readonly label: string;
  readonly href?: string;
}

export interface PageHeaderProps {
  readonly title: string;
  readonly description?: string;
  readonly eyebrow?: string;
  readonly badge?: ReactNode;
  readonly breadcrumbs?: readonly BreadcrumbItem[] | ReactNode;
  readonly actions?: ReactNode;
  readonly bordered?: boolean;
  readonly className?: string;
}

function isBreadcrumbArray(
  value: readonly BreadcrumbItem[] | ReactNode,
): value is readonly BreadcrumbItem[] {
  return Array.isArray(value) && !isValidElement(value);
}

export function PageHeader({
  title,
  description,
  eyebrow,
  badge,
  breadcrumbs,
  actions,
  bordered = true,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-3",
        bordered && "border-b border-border pb-4",
        className,
      )}
    >
      {breadcrumbs ? (
        isBreadcrumbArray(breadcrumbs) ? (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
          >
            {breadcrumbs.map((item, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <Fragment key={`${item.label}-${index}`}>
                  {index > 0 ? (
                    <ChevronRight
                      className="size-3.5 shrink-0 text-muted-foreground/70"
                      aria-hidden="true"
                    />
                  ) : null}
                  {item.href && !isLast ? (
                    <Link
                      href={item.href as Route}
                      className="transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      className={cn(isLast && "font-medium text-foreground")}
                    >
                      {item.label}
                    </span>
                  )}
                </Fragment>
              );
            })}
          </nav>
        ) : (
          <div className="text-xs text-muted-foreground">{breadcrumbs}</div>
        )
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          {eyebrow ? (
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              {eyebrow}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            {badge}
          </div>
          {description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
