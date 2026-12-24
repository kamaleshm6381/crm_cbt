"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { Button } from "@/components/ui/button";
import { CRM_ROLE_LABELS } from "@/config/permissions";
import { useAuth } from "../hooks/useAuth";

function AuthGuardInner({ children }: { readonly children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, isAuthenticated, isReady, canVisitRoute } = useAuth();

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace("/login" as Route);
    }
  }, [isReady, isAuthenticated, router]);

  if (!isReady) {
    return (
      <div className="p-6">
        <LoadingState variant="card" count={4} />
      </div>
    );
  }

  if (!isAuthenticated || !session) {
    return null;
  }

  if (!canVisitRoute(pathname)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <EmptyState
          icon={<ShieldAlert className="size-8 text-destructive" />}
          title="Access Restricted"
          description={`Your current role (${CRM_ROLE_LABELS[session.role]}) does not have permission to access ${pathname}.`}
          action={
            <Button onClick={() => router.replace("/admin" as Route)}>
              Return to My Dashboard
            </Button>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}

export function AuthGuard({ children }: { readonly children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AuthGuardInner>{children}</AuthGuardInner>
    </Suspense>
  );
}
