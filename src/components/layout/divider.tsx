import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const dividerSpacingVariants = cva("", {
  variants: {
    spacing: {
      none: "",
      sm: "my-2",
      md: "my-4",
      lg: "my-6",
    },
  },
  defaultVariants: {
    spacing: "md",
  },
});

export interface DividerProps
  extends VariantProps<typeof dividerSpacingVariants> {
  readonly label?: string;
  readonly orientation?: "horizontal" | "vertical";
  readonly className?: string;
}

export function Divider({
  label,
  orientation = "horizontal",
  spacing,
  className,
}: DividerProps) {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn("w-px self-stretch bg-border", className)}
      />
    );
  }

  if (label) {
    return (
      <div
        role="separator"
        aria-orientation="horizontal"
        className={cn(
          "flex items-center gap-3",
          dividerSpacingVariants({ spacing }),
          className,
        )}
      >
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          {label}
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
    );
  }

  return (
    <hr
      className={cn(
        "h-px w-full border-0 bg-border",
        dividerSpacingVariants({ spacing }),
        className,
      )}
    />
  );
}

