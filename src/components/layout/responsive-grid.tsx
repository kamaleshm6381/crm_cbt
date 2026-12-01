import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const responsiveGridVariants = cva("grid", {
  variants: {
    columns: {
      1: "grid-cols-1",
      2: "grid-cols-1 md:grid-cols-2",
      3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
      4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
    },
    gap: {
      sm: "gap-3",
      md: "gap-4 sm:gap-5",
      lg: "gap-6",
    },
  },
  defaultVariants: {
    columns: 4,
    gap: "md",
  },
});

export interface ResponsiveGridProps
  extends VariantProps<typeof responsiveGridVariants> {
  readonly children: ReactNode;
  readonly className?: string;
}

export function ResponsiveGrid({
  children,
  columns,
  gap,
  className,
}: ResponsiveGridProps) {
  return (
    <div className={cn(responsiveGridVariants({ columns, gap }), className)}>
      {children}
    </div>
  );
}

