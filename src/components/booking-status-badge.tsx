import type { BookingStatus } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

interface StatusInfo {
  label: string;
  /** One sentence for the person who booked. */
  forBooker: string;
  /** One sentence for a room manager. */
  forManager: string;
  className: string;
  marker: string;
}

export const STATUS_INFO: Record<BookingStatus, StatusInfo> = {
  pending: {
    label: "Waiting for approval",
    forBooker: "A room manager will look at your request. You'll get an email with the answer.",
    forManager: "Needs your decision: approve or decline.",
    className: "bg-uzh-gold-1 text-uzh-ink",
    marker: "bg-uzh-gold-4",
  },
  confirmed: {
    label: "Confirmed",
    forBooker: "The room is yours at this time.",
    forManager: "Confirmed — the room is reserved.",
    className: "bg-uzh-apple-1 text-uzh-apple-5",
    marker: "bg-uzh-apple-5",
  },
  rejected: {
    label: "Declined",
    forBooker: "A room manager could not approve this request. Please choose another time or room.",
    forManager: "Declined — the person was informed by email.",
    className: "bg-uzh-orange-1 text-uzh-orange-5",
    marker: "bg-uzh-orange-4",
  },
  cancelled: {
    label: "Cancelled",
    forBooker: "This booking was cancelled. The room is free again for others.",
    forManager: "Cancelled — the room is free again.",
    className: "bg-uzh-light-grey-2 text-uzh-body",
    marker: "bg-uzh-grey-3",
  },
};

export function statusLabel(status: BookingStatus): string {
  return STATUS_INFO[status].label;
}

/** Status as a tag: text plus a square marker, so it never depends on colour alone. */
export function StatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  const info = STATUS_INFO[status];
  return (
    <span className={cn("uzh-tag", info.className, className)}>
      <span aria-hidden="true" className={cn("size-2", info.marker)} />
      {info.label}
    </span>
  );
}
