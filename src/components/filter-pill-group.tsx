"use client";

import { cn } from "@/lib/utils";

interface FilterPillGroupProps {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  /** Visually hide the label (it is still read out by screen readers). */
  hideLabel?: boolean;
}

/** Single-choice pill buttons. Every option is visible — no hidden dropdown to discover. */
export function FilterPillGroup({ label, options, value, onChange, hideLabel }: FilterPillGroupProps) {
  return (
    <fieldset>
      <legend className={cn("mb-2 text-base font-semibold text-uzh-ink", hideLabel && "sr-only")}>
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                "min-h-10 rounded-full border-2 px-4 text-sm font-semibold transition-colors",
                active
                  ? "border-uzh-blue bg-uzh-blue text-white"
                  : "border-uzh-light-grey-5 bg-white text-uzh-ink hover:border-uzh-blue",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
