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
  badge,
  breadcrumbs,
  actions,
  bordered = true,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#0B1120] via-[#17153B] to-[#2E2978] px-5 py-4 text-white shadow-sm",
        bordered && "border border-indigo-900/40",
        className,
      )}
    >
      {breadcrumbs ? (
        isBreadcrumbArray(breadcrumbs) ? (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1 text-xs text-indigo-200/80"
          >
            {breadcrumbs.map((item, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <Fragment key={`${item.label}-${index}`}>
                  {index > 0 ? (
                    <ChevronRight
                      className="size-3.5 shrink-0 text-indigo-300/70"
                      aria-hidden="true"
                    />
                  ) : null}
                  {item.href && !isLast ? (
                    <Link
                      href={item.href as Route}
                      className="transition-colors hover:text-white"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      className={cn(isLast && "font-medium text-white")}
                    >
                      {item.label}
                    </span>
                  )}
                </Fragment>
              );
            })}
          </nav>
        ) : (
          <div className="text-xs text-indigo-200/80">{breadcrumbs}</div>
        )
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-white">
              {title}
            </h1>
            {badge}
          </div>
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
