import { format, parseISO } from "date-fns";

/** Calendar-leaf style date block: weekday, big day number, month. */
export function BookingDate({ date }: { date: string }) {
  const d = parseISO(date);
  return (
    <div className="flex w-20 shrink-0 flex-col items-center justify-center bg-uzh-tint py-2 text-center" aria-hidden="true">
      <span className="text-sm font-semibold uppercase text-uzh-blue">{format(d, "EEE")}</span>
      <span className="text-3xl font-bold leading-none text-uzh-ink">{format(d, "d")}</span>
      <span className="text-sm text-uzh-body">{format(d, "MMM yyyy")}</span>
    </div>
  );
}
