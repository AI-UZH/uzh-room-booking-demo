"use client";

import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CapacityRangeFilter, type CapacityRange } from "@/components/capacity-range-filter";
import { FilterPillGroup } from "@/components/filter-pill-group";
import { HelpTip } from "@/components/explainer";
import { UiChevronDown, UiSearch } from "@/components/uzh-icons";
import type { AccessibilityFilter } from "@/lib/accessibility-filter";
import type { Building, RoomType } from "@/lib/rooms";

export type RoomView = "grid" | "list";

interface FiltersPanelProps {
  capacityRange: CapacityRange;
  onCapacityRangeChange: (value: CapacityRange) => void;
  building: Building | "all";
  onBuildingChange: (value: Building | "all") => void;
  roomTypes: RoomType[];
  roomTypeSlug: string;
  onRoomTypeChange: (value: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  date: Date;
  onDateChange: (value: Date) => void;
  onlyAvailable: boolean;
  onOnlyAvailableChange: (value: boolean) => void;
  accessibility: AccessibilityFilter;
  onAccessibilityChange: (value: AccessibilityFilter) => void;
  /** Hide the date picker and availability option (visitors who aren't logged in don't see availability). */
  showAvailability?: boolean;
}

const LOCATIONS: { value: Building | "all"; label: string }[] = [
  { value: "all", label: "All locations" },
  { value: "Zentrum", label: "Zentrum (city centre)" },
  { value: "Irchel", label: "Irchel" },
  { value: "Oerlikon", label: "Oerlikon" },
];

export function FiltersPanel({
  capacityRange,
  onCapacityRangeChange,
  building,
  onBuildingChange,
  roomTypes,
  roomTypeSlug,
  onRoomTypeChange,
  search,
  onSearchChange,
  date,
  onDateChange,
  onlyAvailable,
  onOnlyAvailableChange,
  accessibility,
  onAccessibilityChange,
  showAvailability = true,
}: FiltersPanelProps) {
  return (
    <section aria-labelledby="filters-heading" className="uzh-card p-5 sm:p-6">
      <h2 id="filters-heading" className="text-xl">
        What are you looking for?
      </h2>
      <p className="mt-1 text-base text-uzh-body">
        Fill in as much or as little as you like — the list of rooms below updates straight away.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-6">
          <label htmlFor="room-search" className="mb-2 block text-base font-semibold text-uzh-ink">
            Search by name, building or feature
          </label>
          <div className="relative">
            <UiSearch className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-uzh-blue" />
            <input
              id="room-search"
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="e.g. Aula, KOL, projector"
              className="h-12 w-full border border-input bg-white pl-11 pr-3 text-base text-uzh-ink outline-none placeholder:text-uzh-grey-3 focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue"
            />
          </div>
        </div>

        <div className={showAvailability ? "md:col-span-3" : "md:col-span-6"}>
          <label htmlFor="room-location" className="mb-2 block text-base font-semibold text-uzh-ink">
            Location
          </label>
          <Select value={building} onValueChange={(v) => onBuildingChange(v as Building | "all")}>
            <SelectTrigger id="room-location" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCATIONS.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {showAvailability && (
          <div className="md:col-span-3">
            <label htmlFor="room-date" className="mb-2 block text-base font-semibold text-uzh-ink">
              Day
            </label>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  id="room-date"
                  type="button"
                  className="flex h-12 w-full items-center justify-between border border-input bg-white px-3.5 text-left text-base text-uzh-ink focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue"
                >
                  {format(date, "EEEE, d MMMM")}
                  <UiChevronDown className="size-4 text-uzh-blue" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => d && onDateChange(d)}
                  disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        )}

        <div className="md:col-span-12">
          <FilterPillGroup
            label="Type of room"
            value={roomTypeSlug}
            onChange={onRoomTypeChange}
            options={[
              { value: "all", label: "All types" },
              ...roomTypes.map((rt) => ({ value: rt.slug, label: rt.name })),
            ]}
          />
        </div>

        <div className="md:col-span-6">
          <CapacityRangeFilter value={capacityRange} onChange={onCapacityRangeChange} />
        </div>

        <fieldset className="flex flex-col gap-3 md:col-span-6">
          <legend className="mb-2 text-base font-semibold text-uzh-ink">Must have</legend>
          {showAvailability && (
            <CheckboxField
              id="only-available"
              checked={onlyAvailable}
              onChange={onOnlyAvailableChange}
              hint={`Hide rooms that are fully booked on ${format(date, "EEEE, d MMMM")}.`}
            >
              Free on the chosen day
            </CheckboxField>
          )}
          <CheckboxField
            id="acc-wheelchair"
            checked={accessibility.wheelchair}
            onChange={(checked) => onAccessibilityChange({ ...accessibility, wheelchair: checked })}
            hint="You can reach the room from the street without any steps."
          >
            Step-free access (wheelchair, walker, pram)
          </CheckboxField>
          <CheckboxField
            id="acc-hearing"
            checked={accessibility.hearingLoop}
            onChange={(checked) => onAccessibilityChange({ ...accessibility, hearingLoop: checked })}
            hint="Sends sound straight to hearing aids set to the “T” programme."
          >
            Hearing loop
          </CheckboxField>
          <CheckboxField
            id="acc-no-steps"
            checked={accessibility.noStepsInside}
            onChange={(checked) => onAccessibilityChange({ ...accessibility, noStepsInside: checked })}
          >
            No steps inside the room
          </CheckboxField>
          <HelpTip question="Where does the accessibility information come from?">
            From Uniability, the University of Zurich&apos;s accessibility guide. Its team visited
            each room and measured doors, ramps and steps. Open a room to see the full report.
          </HelpTip>
        </fieldset>
      </div>
    </section>
  );
}

/** Result count, sorting and grid/list switch, shown just above the results. */
export function ResultsBar({
  count,
  total,
  onReset,
  canReset,
  view,
  onViewChange,
  children,
}: {
  count: number;
  total: number;
  onReset: () => void;
  canReset: boolean;
  view: RoomView;
  onViewChange: (value: RoomView) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-uzh-light-grey-3 pb-4 lg:flex-row lg:items-center lg:justify-between">
      <p className="text-lg text-uzh-ink" aria-live="polite">
        <strong>{count}</strong> of {total} rooms match
        {canReset && (
          <Button variant="link" className="ml-3 min-h-0 align-baseline text-base" onClick={onReset}>
            Clear all filters
          </Button>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        {children}
        <div className="flex items-center gap-2" role="group" aria-label="Show rooms as">
          <span className="text-base font-semibold text-uzh-ink">Show as</span>
          {(["grid", "list"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => onViewChange(v)}
              className={
                view === v
                  ? "min-h-10 rounded-full border-2 border-uzh-blue bg-uzh-blue px-4 text-sm font-semibold text-white"
                  : "min-h-10 rounded-full border-2 border-uzh-light-grey-5 bg-white px-4 text-sm font-semibold text-uzh-ink hover:border-uzh-blue"
              }
            >
              {v === "grid" ? "Cards" : "List"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
