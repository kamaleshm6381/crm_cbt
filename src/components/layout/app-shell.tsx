import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AppShellProps {
  readonly sidebar?: ReactNode;
  readonly header?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}

export function AppShell({
  sidebar,
  header,
  children,
  className,
}: AppShellProps) {
  return (
    <div className={cn("flex min-h-screen w-full bg-background", className)}>
      {sidebar}
      <div className="flex min-w-0 flex-1 flex-col">
        {header}
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

