"use client";

import { openDemoGuide } from "@/components/demo-overlays";

/**
 * Always-visible strip at the very top of every page. People must never
 * mistake this for the real UZH room booking system.
 */
export function DemoBanner() {
  return (
    <div className="bg-uzh-gold-1 text-uzh-ink">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm md:px-10 xl:px-[100px]">
        <span className="uzh-tag bg-uzh-gold text-uzh-ink">
          <span aria-hidden="true" className="size-2 bg-uzh-ink" />
          Demo
        </span>
        <p className="min-w-0 flex-1">
          <strong>This is a demonstration, not the real UZH booking system.</strong>{" "}
          <span className="hidden sm:inline">
            It was built with the help of AI to show what&apos;s possible. No real rooms are
            reserved.
          </span>
        </p>
        <button
          type="button"
          onClick={openDemoGuide}
          className="font-semibold text-uzh-ink underline underline-offset-2 hover:text-uzh-blue"
        >
          What does this mean?
        </button>
      </div>
    </div>
  );
}
