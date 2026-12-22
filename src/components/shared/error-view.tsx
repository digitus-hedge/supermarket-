"use client";
import { CloudOff } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";

export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div role="alert">
      <EmptyState icon={CloudOff} title="This page couldn't load" action={<Button onClick={reset}>Try again</Button>}>
        We couldn&apos;t reach our database just now. Your data is safe. Try again in a moment.
        {error.digest && <span className="mt-2 block text-xs">Reference: {error.digest}</span>}
      </EmptyState>
    </div>
  );
}
