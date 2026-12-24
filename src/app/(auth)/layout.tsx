import type { ReactNode } from "react";

export default function AuthLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh w-full items-center justify-center overflow-x-hidden bg-slate-100 px-4 py-6 sm:px-6 lg:px-8 dark:bg-slate-950">
      {children}
    </div>
  );
}
