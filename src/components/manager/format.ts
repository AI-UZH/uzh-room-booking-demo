import { differenceInCalendarDays, format, formatDistanceToNowStrict, parseISO } from "date-fns";

/** "Today", "Tomorrow", "In 5 days", "Yesterday", "3 days ago". */
export function relativeDay(date: string): string {
  const diff = differenceInCalendarDays(parseISO(date), new Date());
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return diff > 0 ? `In ${diff} days` : `${-diff} days ago`;
}

export function longDate(date: string): string {
  return format(parseISO(date), "EEEE, d MMMM yyyy");
}

/** "3 hours ago" for timestamps. */
export function ago(timestamp: string): string {
  return `${formatDistanceToNowStrict(parseISO(timestamp))} ago`;
}

export function stamp(timestamp: string): string {
  return format(parseISO(timestamp), "d MMM yyyy, HH:mm");
}
