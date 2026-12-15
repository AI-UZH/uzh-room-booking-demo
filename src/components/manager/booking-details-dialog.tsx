"use client";

import { StatusBadge, STATUS_INFO } from "@/components/booking-status-badge";
import { Callout } from "@/components/explainer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { AppBooking } from "@/lib/data/booking-types";
import { EventRequestSummary } from "@/components/manager/event-request-summary";
import { ago, longDate, relativeDay, stamp } from "@/components/manager/format";

export interface BookingActions {
  onApprove?: (b: AppBooking) => void;
  onDecline?: (b: AppBooking) => void;
  onMove?: (b: AppBooking) => void;
  onCancel?: (b: AppBooking) => void;
}

/** Everything about one booking, its history, and what can be done with it. */
export function BookingDetailsDialog({
  booking,
  onOpenChange,
  actions,
  busy,
}: {
  booking: AppBooking | null;
  onOpenChange: (open: boolean) => void;
  actions: BookingActions;
  busy: boolean;
}) {
  return (
    <Dialog open={!!booking} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {booking && <Details booking={booking} actions={actions} busy={busy} />}
      </DialogContent>
    </Dialog>
  );
}

function Details({ booking: b, actions, busy }: { booking: AppBooking; actions: BookingActions; busy: boolean }) {
  const active = b.status === "pending" || b.status === "confirmed";
  const tooMany = b.attendees != null && b.attendees > b.capacity;

  const rows: [string, React.ReactNode][] = [
    ["Room", <>{b.roomName}</>],
    ["Where", [b.address, b.building].filter(Boolean).join(" · ")],
    ["Day", <>{longDate(b.date)} <span className="font-normal text-uzh-body">({relativeDay(b.date)})</span></>],
    ["Time", `${b.startTime} to ${b.endTime}`],
    ["People", b.attendees != null ? `${b.attendees} of ${b.capacity} seats` : `Not given (room has ${b.capacity} seats)`],
    ["What for", b.purpose || "Not given"],
    ["Booked by", <>{b.bookedByName || "–"} <a href={`mailto:${b.bookedByEmail}`} className="uzh-link ml-1 font-normal">{b.bookedByEmail}</a></>],
  ];

  return (
    <>
      <DialogHeader className="pr-24">
        <p className="uzh-kicker">Booking details</p>
        <DialogTitle>{b.purpose || b.roomName}</DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={b.status} />
            <span>{STATUS_INFO[b.status].forManager}</span>
          </div>
        </DialogDescription>
      </DialogHeader>

      {tooMany && (
        <Callout tone="warning" title="More people than seats">
          {b.attendees} people are expected, but the room only has {b.capacity} seats.
        </Callout>
      )}

      <dl className="divide-y divide-uzh-light-grey-3 border border-uzh-light-grey-3 text-base">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:gap-6">
            <dt className="text-uzh-body sm:w-32 sm:shrink-0">{label}</dt>
            <dd className="font-semibold text-uzh-ink">{value}</dd>
          </div>
        ))}
      </dl>

      {b.eventRequest && (
        <section aria-labelledby="er-heading">
          <h3 id="er-heading" className="text-lg">
            Official event form (Campus Culture)
          </h3>
          <div className="mt-2">
            <EventRequestSummary details={b.eventRequest} />
          </div>
        </section>
      )}

      <section aria-labelledby="hist-heading">
        <h3 id="hist-heading" className="text-lg">
          History
        </h3>
        <ol className="mt-2 flex flex-col gap-1.5 text-base text-uzh-ink">
          <li>
            <strong>Requested</strong> {stamp(b.createdAt)} <span className="text-uzh-body">({ago(b.createdAt)})</span>
          </li>
          {b.decidedAt && (
            <li>
              <strong>{b.status === "rejected" ? "Declined" : "Approved"}</strong> by {b.decidedByName || "a room manager"} on{" "}
              {stamp(b.decidedAt)}
            </li>
          )}
          {b.modifiedAt && (
            <li>
              <strong>Changed</strong> by {b.modifiedByName || "someone"} on {stamp(b.modifiedAt)}
            </li>
          )}
          {b.status === "cancelled" && (
            <li>
              <strong>Cancelled</strong>
            </li>
          )}
        </ol>
        {b.decisionNote && (
          <Callout className="mt-3" title="Message sent to the person">
            {b.decisionNote}
          </Callout>
        )}
      </section>

      {active && (actions.onApprove || actions.onDecline || actions.onMove || actions.onCancel) && (
        <DialogFooter>
          {actions.onCancel && b.status === "confirmed" && (
            <Button variant="destructive" disabled={busy} onClick={() => actions.onCancel!(b)}>
              Cancel booking
            </Button>
          )}
          {actions.onMove && (
            <Button variant="outline" disabled={busy} onClick={() => actions.onMove!(b)}>
              Move to another time
            </Button>
          )}
          {b.status === "pending" && actions.onDecline && (
            <Button variant="destructive" disabled={busy} onClick={() => actions.onDecline!(b)}>
              Decline
            </Button>
          )}
          {b.status === "pending" && actions.onApprove && (
            <Button variant="success" disabled={busy} onClick={() => actions.onApprove!(b)}>
              Approve
            </Button>
          )}
        </DialogFooter>
      )}
    </>
  );
}
