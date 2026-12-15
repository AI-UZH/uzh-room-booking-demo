"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { UiError } from "@/components/uzh-icons";

/**
 * Friendly fallback instead of Next's bare "Application error" screen.
 * The most common cause in practice is a tab that was opened before a new
 * version was deployed, so the main action is a full page reload.
 */
export default function Error({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="mx-auto flex max-w-2xl flex-col items-start gap-5 px-4 py-20 sm:px-10">
      <UiError className="size-10 text-uzh-blue" aria-hidden />
      <h1 className="text-3xl">Sorry, something went wrong</h1>
      <p className="text-lg text-uzh-body">
        This usually happens when the page was open while we published a new version of this demo.
        Reloading the page fixes it.
      </p>
      <Button size="lg" onClick={() => window.location.reload()}>
        Reload the page
      </Button>
    </main>
  );
}
