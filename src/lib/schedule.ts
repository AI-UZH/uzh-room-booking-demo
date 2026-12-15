import { format } from "date-fns";
import type { BusySlot } from "@/lib/data/booking-types";
import { isInPast } from "@/lib/booking-rules";

/** Bookable start times: every full hour from 08:00 to 17:00 (the last booking ends at 18:00). */
export const TIME_SLOTS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
];

/** Every hourly boundary, i.e. the possible end times (plus 08:00). */
export const TIME_BOUNDARIES = [...TIME_SLOTS, "18:00"];

/** The boundary one hour after `time`, or undefined if `time` isn't a known boundary / is the last one. */
export function nextBoundary(time: string): string | undefined {
  const i = TIME_BOUNDARIES.indexOf(time);
  if (i === -1 || i === TIME_BOUNDARIES.length - 1) return undefined;
  return TIME_BOUNDARIES[i + 1];
}

/**
 * Local-calendar-day key, e.g. "2026-09-16" — NOT `date.toISOString()`,
 * which converts to UTC first and silently rolls the date back by one
 * for any viewer west of UTC (a real bug this once had: editing a
 * booking without touching the date picker still shifted it a day).
 */
export function dateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** Whether the hour starting at `time` overlaps an existing booking. */
export function isSlotBusy(
  busySlots: BusySlot[],
  roomId: string,
  date: string,
  time: string,
  /** Ignore this booking (e.g. the one being edited). */
  ignore?: { date: string; startTime: string; endTime: string },
): boolean {
  return busySlots.some(
    (b) =>
      b.roomId === roomId &&
      b.date === date &&
      time >= b.startTime &&
      time < b.endTime &&
      !(ignore && ignore.date === b.date && ignore.startTime === b.startTime && ignore.endTime === b.endTime),
  );
}

/** Whether the whole range [start, end) is free. */
export function isRangeFree(
  busySlots: BusySlot[],
  roomId: string,
  date: string,
  start: string,
  end: string,
): boolean {
  return !busySlots.some(
    (b) => b.roomId === roomId && b.date === date && b.startTime < end && start < b.endTime,
  );
}

export type SlotState = "free" | "taken" | "past";

export function slotState(busySlots: BusySlot[], roomId: string, date: string, time: string): SlotState {
  if (isInPast(date, time)) return "past";
  return isSlotBusy(busySlots, roomId, date, time) ? "taken" : "free";
}

export interface RoomAvailability {
  /** At least one bookable slot is still free that day. */
  hasAvailability: boolean;
  /** Earliest free slot that hasn't already started, if any. */
  nextFreeSlot: string | null;
  /** Number of free hours left that day. */
  freeHours: number;
}

export function getRoomAvailability(
  busySlots: BusySlot[],
  roomId: string,
  date: string,
): RoomAvailability {
  const free = TIME_SLOTS.filter((t) => slotState(busySlots, roomId, date, t) === "free");
  return { hasAvailability: free.length > 0, nextFreeSlot: free[0] ?? null, freeHours: free.length };
}
