/**
 * Plain-language booking rules shared by the booking form (to explain
 * problems before anything is sent) and the server actions (so they can't
 * be skipped). The database still has the final word on double bookings.
 */

const ZURICH = "Europe/Zurich";

/** "Now" in Zurich as `yyyy-MM-dd` + `HH:mm`, independent of the server's or viewer's time zone. */
export function zurichNow(): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZURICH,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** True once the slot's start time has passed (Zurich time). */
export function isInPast(date: string, time: string): boolean {
  const now = zurichNow();
  return date < now.date || (date === now.date && time <= now.time);
}

const TIME_RE = /^\d{2}:\d{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateBooking(input: {
  date: string;
  startTime: string;
  endTime: string;
  attendees?: number | null;
  capacity?: number;
  /** Admins may move a booking without the "not in the past" rule (e.g. fixing records). */
  allowPast?: boolean;
}): string | null {
  if (!DATE_RE.test(input.date)) return "Please choose a date.";
  if (!TIME_RE.test(input.startTime)) return "Please choose a start time.";
  if (!TIME_RE.test(input.endTime)) return "Please choose an end time.";
  if (input.endTime <= input.startTime) return "The end time needs to be after the start time.";
  if (!input.allowPast && isInPast(input.date, input.startTime)) {
    return "That time has already passed. Please choose a later time or another day.";
  }
  if (input.attendees != null) {
    if (!Number.isInteger(input.attendees) || input.attendees < 1) {
      return "The number of people should be a whole number of at least 1.";
    }
    if (input.capacity && input.attendees > input.capacity) {
      return `This room has seats for ${input.capacity} people. Please choose a bigger room or fewer people.`;
    }
  }
  return null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

/** Turns technical database errors into something a non-technical person can act on. */
export function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("already booked")) {
    return "Someone else has already booked this room at that time. Please choose another time or another room.";
  }
  if (m.includes("end_after_start") || m.includes("end time must be after")) {
    return "The end time needs to be after the start time.";
  }
  if (m.includes("sign in")) return "Please log in first — then you can book.";
  if (m.includes("not authorized") || m.includes("permission denied") || m.includes("row-level security")) {
    return "Your account isn't allowed to do this. Try the demo account for the right role.";
  }
  if (m.includes("not found") || m.includes("no longer")) {
    return "This booking or room can no longer be changed — it may have been updated by someone else. Please reload the page.";
  }
  if (m.includes("fetch failed") || m.includes("network")) {
    return "We couldn't reach the server. Please check your internet connection and try again.";
  }
  return message;
}
