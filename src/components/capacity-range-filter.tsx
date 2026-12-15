"use client";

import { cn } from "@/lib/utils";

export interface CapacityRange {
  min: number | null;
  max: number | null;
}

export const ANY_CAPACITY: CapacityRange = { min: null, max: null };

export function isCapacityRangeActive(range: CapacityRange): boolean {
  return range.min !== null || range.max !== null;
}

export function matchesCapacityRange(capacity: number, range: CapacityRange): boolean {
  if (range.min !== null && capacity < range.min) return false;
  if (range.max !== null && capacity > range.max) return false;
  return true;
}

const PRESETS: { label: string; range: CapacityRange }[] = [
  { label: "Any size", range: ANY_CAPACITY },
  { label: "Up to 30", range: { min: null, max: 30 } },
  { label: "30 – 100", range: { min: 30, max: 100 } },
  { label: "100 – 300", range: { min: 100, max: 300 } },
  { label: "More than 300", range: { min: 300, max: null } },
];

function sameRange(a: CapacityRange, b: CapacityRange): boolean {
  return a.min === b.min && a.max === b.max;
}

/** A sensible "not absurdly bigger than I need" ceiling for a given group size. */
function suggestedMax(people: number): number {
  const target = people * 2;
  const step = target <= 50 ? 10 : target <= 200 ? 25 : 50;
  return Math.ceil(target / step) * step;
}

/**
 * "How many people?" — one number box plus a few size presets. Typing a
 * number shows rooms with at least that many seats (and hides halls that
 * would be far too big, which can be switched off).
 */
export function CapacityRangeFilter({
  value,
  onChange,
  idPrefix = "people",
}: {
  value: CapacityRange;
  onChange: (value: CapacityRange) => void;
  idPrefix?: string;
}) {
  const typed = value.min !== null && !PRESETS.some((p) => sameRange(p.range, value));
  const people = typed ? value.min : null;

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-base font-semibold text-uzh-ink">How many people?</legend>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={`${idPrefix}-count`} className="sr-only">
          Number of people
        </label>
        <input
          id={`${idPrefix}-count`}
          type="number"
          inputMode="numeric"
          min={1}
          placeholder="e.g. 25"
          value={people ?? ""}
          onChange={(e) => {
            const n = Math.round(Number(e.target.value));
            if (!e.target.value.trim() || !Number.isFinite(n) || n < 1) {
              onChange(ANY_CAPACITY);
            } else {
              onChange({ min: n, max: suggestedMax(n) });
            }
          }}
          className="h-12 w-32 border border-input bg-white px-3.5 text-base text-uzh-ink outline-none focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue"
        />
        <span className="text-base text-uzh-body">people</span>
      </div>
      {people !== null && value.max !== null && (
        <p className="text-sm text-uzh-body">
          Showing rooms for {people} to {value.max} people.{" "}
          <button
            type="button"
            className="font-semibold text-uzh-link underline underline-offset-2"
            onClick={() => onChange({ min: people, max: null })}
          >
            Also show bigger rooms
          </button>
        </p>
      )}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Room size">
        {PRESETS.map((p) => {
          const active = sameRange(value, p.range);
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(p.range)}
              className={cn(
                "min-h-10 rounded-full border-2 px-4 text-sm font-semibold transition-colors",
                active
                  ? "border-uzh-blue bg-uzh-blue text-white"
                  : "border-uzh-light-grey-5 bg-white text-uzh-ink hover:border-uzh-blue",
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
