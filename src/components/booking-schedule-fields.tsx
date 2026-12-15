"use client";

import { useEffect, useState } from "react";
import { addDays, format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UiChevronDown } from "@/components/uzh-icons";
import { isInPast } from "@/lib/booking-rules";
import type { BusySlot } from "@/lib/data/booking-types";
import { getBusySlots } from "@/lib/data/bookings";
import { TIME_BOUNDARIES, TIME_SLOTS, dateKey } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Loads when a room is taken (never by whom), so the edit dialogs can grey
 * out times that would clash — leaving out the booking being edited.
 */
function useRoomBusySlots(roomId: string, ignore: { date: string; startTime: string; endTime: string }) {
  const [slots, setSlots] = useState<BusySlot[]>([]);
  useEffect(() => {
    let cancelled = false;
    getBusySlots(createClient(), [roomId], dateKey(addDays(new Date(), -1)), dateKey(addDays(new Date(), 180)))
      .then((all) => {
        if (cancelled) return;
        setSlots(
          all.filter(
            (b) => !(b.date === ignore.date && b.startTime === ignore.startTime && b.endTime === ignore.endTime),
          ),
        );
      })
      .catch(() => {
        // Availability is a convenience here — the server still refuses clashes.
      });
    return () => {
      cancelled = true;
    };
  }, [roomId, ignore.date, ignore.startTime, ignore.endTime]);
  return slots;
}

/** The date/time/people/purpose fields shared by "My bookings" and the managers' reschedule dialog. */
export interface BookingScheduleFieldsProps {
  roomId: string;
  /** The booking as it is now — its own slot doesn't count as "taken". */
  original: { date: string; startTime: string; endTime: string };
  date: Date;
  onDateChange: (date: Date) => void;
  startTime: string;
  endTime: string;
  onStartTimeChange: (time: string) => void;
  onEndTimeChange: (time: string) => void;
  attendees: string;
  onAttendeesChange: (value: string) => void;
  purpose: string;
  onPurposeChange: (value: string) => void;
  capacity: number;
  disablePastDates?: boolean;
}

export function BookingScheduleFields({
  roomId,
  original,
  date,
  onDateChange,
  startTime,
  endTime,
  onStartTimeChange,
  onEndTimeChange,
  attendees,
  onAttendeesChange,
  purpose,
  onPurposeChange,
  capacity,
  disablePastDates = true,
}: BookingScheduleFieldsProps) {
  const busy = useRoomBusySlots(roomId, original);
  const key = dateKey(date);
  const taken = (t: string) => busy.some((b) => b.date === key && t >= b.startTime && t < b.endTime);
  const unavailable = (t: string) => taken(t) || (disablePastDates && isInPast(key, t));

  const endOptions: string[] = [];
  for (const t of TIME_BOUNDARIES) {
    if (t <= startTime) continue;
    if (busy.some((b) => b.date === key && b.startTime < t && startTime < b.endTime)) break;
    endOptions.push(t);
  }

  const timeButton = (t: string, selected: boolean, disabled: boolean, onClick: () => void) => (
    <button
      key={t}
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "min-h-11 border-2 text-base font-semibold transition-colors",
        selected
          ? "border-uzh-blue bg-uzh-blue text-white"
          : disabled
            ? "cursor-not-allowed border-transparent bg-uzh-light-grey-2 text-uzh-grey-3 line-through"
            : "border-uzh-light-grey-5 bg-white text-uzh-ink hover:border-uzh-blue",
      )}
    >
      {t}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-1.5 text-base font-semibold text-uzh-ink">Day</p>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex h-12 w-full items-center justify-between border border-input bg-white px-3.5 text-left text-base text-uzh-ink focus-visible:outline-2 focus-visible:outline-uzh-blue"
            >
              {format(date, "EEEE, d MMMM yyyy")}
              <UiChevronDown className="size-4 text-uzh-blue" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              defaultMonth={date}
              onSelect={(d) => d && onDateChange(d)}
              disabled={disablePastDates ? { before: new Date(new Date().setHours(0, 0, 0, 0)) } : undefined}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <div>
        <p className="mb-1.5 text-base font-semibold text-uzh-ink">Start time</p>
        <div className="grid grid-cols-5 gap-1.5">
          {TIME_SLOTS.map((t) =>
            timeButton(t, startTime === t, unavailable(t) && startTime !== t, () => {
              onStartTimeChange(t);
              const i = TIME_BOUNDARIES.indexOf(t);
              if (!(endTime > t)) onEndTimeChange(TIME_BOUNDARIES[i + 1] ?? endTime);
            }),
          )}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-base font-semibold text-uzh-ink">End time</p>
        <div className="grid grid-cols-5 gap-1.5">
          {endOptions.map((t) => timeButton(t, endTime === t, false, () => onEndTimeChange(t)))}
        </div>
        <p className="mt-1.5 text-sm text-uzh-body">Crossed-out times are already taken or have passed.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-attendees" className="mb-1.5 block text-base font-semibold text-uzh-ink">
            Number of people
          </label>
          <Input
            id="edit-attendees"
            type="number"
            inputMode="numeric"
            min={1}
            max={capacity}
            value={attendees}
            onChange={(e) => onAttendeesChange(e.target.value)}
            placeholder={`up to ${capacity}`}
          />
        </div>
        <div>
          <label htmlFor="edit-purpose" className="mb-1.5 block text-base font-semibold text-uzh-ink">
            What is it for?
          </label>
          <Input
            id="edit-purpose"
            value={purpose}
            maxLength={200}
            onChange={(e) => onPurposeChange(e.target.value)}
            placeholder="e.g. Team meeting"
          />
        </div>
      </div>
    </div>
  );
}
