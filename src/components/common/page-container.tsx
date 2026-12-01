import type { ElementType, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const pageContainerVariants = cva(
  "mx-auto flex w-full flex-col px-4 py-6 sm:px-6 lg:px-8",
  {
    variants: {
      maxWidth: {
        sm: "max-w-3xl",
        md: "max-w-5xl",
        lg: "max-w-6xl",
        xl: "max-w-7xl",
        "2xl": "max-w-[1440px]",
        full: "max-w-none",
      },
      spacing: {
        compact: "gap-4 py-4 sm:py-5",
        default: "gap-6 py-6",
        relaxed: "gap-8 py-8",
      },
    },
    defaultVariants: {
      maxWidth: "xl",
      spacing: "default",
    },
  },
);

export interface PageContainerProps
  extends VariantProps<typeof pageContainerVariants> {
  readonly children: ReactNode;
  readonly as?: ElementType;
  readonly className?: string;
}

export function PageContainer({
  children,
  as: Component = "div",
  maxWidth,
  spacing,
  className,
}: PageContainerProps) {
  return (
    <Component
      className={cn(pageContainerVariants({ maxWidth, spacing }), className)}
    >
      {children}
    </Component>
  );
}

