"use client";

import { useEffect } from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/components/common/loading-state";
import { getActiveSession } from "@/features/auth/services/auth.service";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const session = getActiveSession();
    router.replace((session ? "/admin" : "/login") as Route);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <LoadingState variant="card" count={1} label="Loading Screw CRM..." />
    </div>
  );
}
