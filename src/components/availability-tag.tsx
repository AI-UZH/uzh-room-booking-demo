import type { RoomAvailability } from "@/lib/schedule";
import { cn } from "@/lib/utils";

/** "Free from 10:00" / "Fully booked" — text plus a square marker, never colour alone. */
export function AvailabilityTag({
  availability,
  className,
}: {
  availability: RoomAvailability;
  className?: string;
}) {
  const free = availability.hasAvailability;
  return (
    <span
      className={cn(
        "uzh-tag",
        free ? "bg-uzh-apple-1 text-uzh-apple-5" : "bg-uzh-light-grey-2 text-uzh-body",
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-2", free ? "bg-uzh-apple-5" : "bg-uzh-grey-3")} />
      {free ? `Free from ${availability.nextFreeSlot}` : "Fully booked this day"}
    </span>
  );
}
