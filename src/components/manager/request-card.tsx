"use client";

import { BookingDate } from "@/components/booking-date";
import { Button } from "@/components/ui/button";
import { UiPin } from "@/components/uzh-icons";
import type { AppBooking } from "@/lib/data/booking-types";
import { EventRequestFlags } from "@/components/manager/event-request-summary";
import { ago, relativeDay } from "@/components/manager/format";
import { cn } from "@/lib/utils";
import { differenceInCalendarDays, parseISO } from "date-fns";

/** One booking request waiting for a decision — everything needed to decide, and the two buttons to do it. */
export function RequestCard({
  booking: b,
  busy,
  onApprove,
  onDecline,
  onDetails,
}: {
  booking: AppBooking;
  busy: boolean;
  onApprove: () => void;
  onDecline: () => void;
  onDetails: () => void;
}) {
  const daysAway = differenceInCalendarDays(parseISO(b.date), new Date());
  const urgent = daysAway <= 2;
  const tooMany = b.attendees != null && b.attendees > b.capacity;

  return (
    <li className="uzh-card flex flex-col gap-5 p-5 lg:flex-row lg:items-start">
      <BookingDate date={b.date} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("uzh-tag", urgent ? "bg-uzh-orange-1 text-uzh-orange-5" : "bg-uzh-tint text-uzh-blue")}>
            {relativeDay(b.date)}
          </span>
          <span className="text-lg font-semibold text-uzh-ink">
            {b.startTime} to {b.endTime}
          </span>
        </div>
        <h3 className="mt-2 text-xl">{b.purpose || "No purpose given"}</h3>
        <p className="mt-1 flex items-start gap-1.5 text-base text-uzh-ink">
          <UiPin className="mt-1 size-4 shrink-0 text-uzh-blue" />
          <span>
            <strong>{b.roomName}</strong> <span className="text-uzh-body">· {b.building}</span>
          </span>
        </p>
        <p className="mt-1 text-base text-uzh-ink">
          <strong>People:</strong>{" "}
          {b.attendees != null ? (
            <span className={cn(tooMany && "font-semibold text-uzh-orange-5")}>
              {b.attendees} of {b.capacity} seats{tooMany && " — more people than seats!"}
            </span>
          ) : (
            <span className="text-uzh-body">not given (room has {b.capacity} seats)</span>
          )}
        </p>
        <p className="mt-1 text-base text-uzh-body">
          Requested by <strong className="text-uzh-ink">{b.bookedByName || b.bookedByEmail}</strong> · {ago(b.createdAt)}
        </p>
        {b.eventRequest && (
          <div className="mt-3">
            <p className="mb-1.5 text-sm font-semibold text-uzh-ink">Official event form attached:</p>
            <EventRequestFlags details={b.eventRequest} />
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-2 lg:w-56">
        <Button variant="success" disabled={busy} onClick={onApprove}>
          Approve
        </Button>
        <Button variant="destructive" disabled={busy} onClick={onDecline}>
          Decline…
        </Button>
        <Button variant="ghost" size="sm" onClick={onDetails}>
          See all details
        </Button>
      </div>
    </li>
  );
}
