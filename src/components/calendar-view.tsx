"use client";

import { useMemo, useState } from "react";
import { addDays, format, isBefore, startOfDay } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CapacityRangeFilter, matchesCapacityRange, type CapacityRange } from "@/components/capacity-range-filter";
import { FilterPillGroup } from "@/components/filter-pill-group";
import { RoomSortSelect, type RoomSort } from "@/components/room-sort";
import { Callout } from "@/components/explainer";
import { UiChevronDown, UiChevronRight } from "@/components/uzh-icons";
import { cn } from "@/lib/utils";
import { TIME_SLOTS, dateKey, getRoomAvailability, slotState } from "@/lib/schedule";
import type { Room, RoomType } from "@/lib/rooms";
import type { BusySlot } from "@/lib/data/booking-types";

interface CalendarViewProps {
  rooms: Room[];
  busySlots: BusySlot[];
  onSelectSlot: (room: Room, date: Date, time: string) => void;
  onSelectRoom: (room: Room, date: Date) => void;
  roomTypes: RoomType[];
  roomTypeSlug: string;
  onRoomTypeChange: (value: string) => void;
  capacityRange: CapacityRange;
  onCapacityRangeChange: (value: CapacityRange) => void;
  sort: RoomSort;
  onSortChange: (value: RoomSort) => void;
}

/** One day, every room, every hour: a timetable for finding a free slot quickly. */
export function CalendarView({
  rooms,
  busySlots,
  onSelectSlot,
  onSelectRoom,
  roomTypes,
  roomTypeSlug,
  onRoomTypeChange,
  capacityRange,
  onCapacityRangeChange,
  sort,
  onSortChange,
}: CalendarViewProps) {
  const today = startOfDay(new Date());
  const [date, setDate] = useState<Date>(today);
  const [showAll, setShowAll] = useState(false);
  const key = dateKey(date);
  const isToday = key === dateKey(today);

  const filteredRooms = useMemo(
    () =>
      rooms.filter((room) => {
        if (roomTypeSlug !== "all" && room.roomType?.slug !== roomTypeSlug) return false;
        return matchesCapacityRange(room.capacity, capacityRange);
      }),
    [rooms, roomTypeSlug, capacityRange],
  );

  const visibleRooms = useMemo(
    () =>
      showAll
        ? filteredRooms
        : filteredRooms.filter((room) => getRoomAvailability(busySlots, room.id, key).hasAvailability),
    [filteredRooms, showAll, key, busySlots],
  );

  return (
    <div className="flex flex-col gap-6">
      <Callout title="How to read this timetable">
        Each row is a room, each column an hour of the day. Choose a box marked{" "}
        <strong>Free</strong> to start booking that room at that time. Boxes marked{" "}
        <strong>Taken</strong> are already booked. Choose a room&apos;s name to see photos and
        details first.
      </Callout>

      <section className="uzh-card grid grid-cols-1 gap-6 p-5 sm:p-6 md:grid-cols-12">
        <div className="md:col-span-12">
          <p className="mb-2 text-base font-semibold text-uzh-ink">Day</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!isBefore(today, date)}
              onClick={() => setDate((d) => addDays(d, -1))}
            >
              <UiChevronRight className="size-4 rotate-180" />
              Previous day
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex min-h-10 items-center gap-3 border border-input bg-white px-4 text-base font-semibold text-uzh-ink focus-visible:outline-2 focus-visible:outline-uzh-blue"
                >
                  {isToday ? "Today, " : ""}
                  {format(date, "EEEE, d MMMM yyyy")}
                  <UiChevronDown className="size-4 text-uzh-blue" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => d && setDate(d)}
                  disabled={{ before: today }}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
            <Button variant="outline" size="sm" onClick={() => setDate((d) => addDays(d, 1))}>
              Next day
              <UiChevronRight className="size-4" />
            </Button>
            {!isToday && (
              <Button variant="link" className="min-h-0 text-base" onClick={() => setDate(today)}>
                Back to today
              </Button>
            )}
          </div>
        </div>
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
          <CapacityRangeFilter value={capacityRange} onChange={onCapacityRangeChange} idPrefix="cal-people" />
        </div>
        <div className="flex flex-col gap-4 md:col-span-6">
          <CheckboxField
            id="show-all-rooms"
            checked={showAll}
            onChange={setShowAll}
            hint="Normally we hide rooms that have no free hour left on this day."
          >
            Also show fully booked rooms
          </CheckboxField>
          <RoomSortSelect value={sort} onChange={onSortChange} id="cal-sort" />
        </div>
      </section>

      <p className="text-lg text-uzh-ink" aria-live="polite">
        <strong>{visibleRooms.length}</strong> of {filteredRooms.length} rooms shown for{" "}
        {format(date, "EEEE, d MMMM")}
      </p>

      <div className="overflow-x-auto border border-uzh-light-grey-3">
        <table className="w-full border-collapse text-base">
          <caption className="sr-only">
            Free and taken hours per room on {format(date, "EEEE, d MMMM yyyy")}
          </caption>
          <thead>
            <tr className="border-b border-uzh-light-grey-3 bg-uzh-tint">
              <th scope="col" className="sticky left-0 z-10 min-w-56 bg-uzh-tint px-4 py-3 text-left font-semibold text-uzh-ink">
                Room
              </th>
              {TIME_SLOTS.map((time) => (
                <th key={time} scope="col" className="min-w-20 px-1 py-3 text-center font-semibold text-uzh-ink">
                  {time}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRooms.length === 0 ? (
              <tr>
                <td colSpan={TIME_SLOTS.length + 1} className="px-4 py-12 text-center text-uzh-body">
                  No room has a free hour left on this day. Try another day, or tick “Also show
                  fully booked rooms”.
                </td>
              </tr>
            ) : (
              visibleRooms.map((room) => (
                <tr key={room.id} className="border-b border-uzh-light-grey-3 last:border-0">
                  <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-2 text-left font-normal">
                    <button
                      type="button"
                      onClick={() => onSelectRoom(room, date)}
                      className="text-left"
                    >
                      <span className="block font-semibold leading-snug text-uzh-link underline-offset-2 hover:underline">
                        {room.name}
                      </span>
                      <span className="block text-sm text-uzh-body">
                        up to {room.capacity} people · {room.building}
                      </span>
                    </button>
                  </th>
                  {TIME_SLOTS.map((time) => {
                    const state = slotState(busySlots, room.id, key, time);
                    return (
                      <td key={time} className="p-1 text-center">
                        {state === "free" ? (
                          <button
                            type="button"
                            onClick={() => onSelectSlot(room, date, time)}
                            aria-label={`Book ${room.name} at ${time}`}
                            className="h-11 w-full min-w-16 border-2 border-uzh-apple-4 bg-uzh-apple-1 text-sm font-semibold text-uzh-apple-5 transition-colors hover:bg-uzh-apple-5 hover:text-white"
                          >
                            Free
                          </button>
                        ) : (
                          <span
                            className={cn(
                              "flex h-11 w-full min-w-16 items-center justify-center text-sm",
                              state === "taken"
                                ? "bg-uzh-light-grey-2 font-semibold text-uzh-body"
                                : "text-uzh-grey-3",
                            )}
                          >
                            {state === "taken" ? "Taken" : <span aria-label="Already passed">–</span>}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
