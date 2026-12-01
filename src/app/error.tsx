"use client";

import { useEffect } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

interface ErrorPageProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function GlobalSegmentError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-1 items-center justify-center p-6">
      <EmptyState
        title="Something went wrong"
        description="An unexpected error occurred while rendering this view."
        action={<Button onClick={reset}>Try again</Button>}
      />
    </div>
  );
}

