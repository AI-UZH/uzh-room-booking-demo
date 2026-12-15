"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { cancelBookingAction, updateOwnBookingAction } from "@/actions/booking-actions";
import { BookingDate } from "@/components/booking-date";
import { STATUS_INFO, StatusBadge } from "@/components/booking-status-badge";
import { EditBookingDialog, type ScheduleChange } from "@/components/edit-booking-dialog";
import { Callout } from "@/components/explainer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TopicCalendar, UiChevronDown, UiPin } from "@/components/uzh-icons";
import { isInPast } from "@/lib/booking-rules";
import type { AppBooking } from "@/lib/data/booking-types";

function isActive(b: AppBooking) {
  return b.status === "pending" || b.status === "confirmed";
}

/** Upcoming = still active and hasn't ended yet. */
function isUpcoming(b: AppBooking) {
  return isActive(b) && !isInPast(b.date, b.endTime);
}

export function MyBookingsView({ initialBookings }: { initialBookings: AppBooking[] }) {
  const router = useRouter();
  const [bookings, setBookings] = useState(initialBookings);
  const [editing, setEditing] = useState<AppBooking | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<AppBooking | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { upcoming, other } = useMemo(() => {
    const byTime = (a: AppBooking, b: AppBooking) =>
      a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
    return {
      upcoming: bookings.filter(isUpcoming).sort(byTime),
      other: bookings.filter((b) => !isUpcoming(b)).sort((a, b) => byTime(b, a)),
    };
  }, [bookings]);

  const cancel = async (booking: AppBooking) => {
    setBusyId(booking.id);
    const { error } = await cancelBookingAction(booking.id);
    setBusyId(null);
    setCancelling(null);
    if (error) {
      toast.error("We couldn't cancel this booking", { description: error });
      return;
    }
    setBookings((prev) => prev.map((b) => (b.id === booking.id ? { ...b, status: "cancelled" } : b)));
    toast.success("Booking cancelled", { description: "The room is free again. You'll receive a short email (demo)." });
    router.refresh();
  };

  const saveEdit = async (input: ScheduleChange) => {
    if (!editing) return;
    setBusyId(editing.id);
    setEditError(null);
    const { error, status } = await updateOwnBookingAction({ bookingId: editing.id, ...input });
    setBusyId(null);
    if (error) {
      setEditError(error);
      return;
    }
    setBookings((prev) =>
      prev.map((b) => (b.id === editing.id ? { ...b, ...input, status: status ?? b.status, decisionNote: null } : b)),
    );
    setEditing(null);
    toast.success(status === "pending" ? "Saved — sent to a room manager for approval" : "Your booking has been changed", {
      description: "You'll receive an email with the new details (demo).",
    });
    router.refresh();
  };

  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 bg-uzh-tint px-6 py-16 text-center">
        <TopicCalendar className="size-14 text-uzh-blue" />
        <h2 className="text-2xl">You haven&apos;t booked a room yet</h2>
        <p className="max-w-md text-base text-uzh-body">
          Find a room on the start page and choose a free time. Your bookings then appear here, and
          you can change or cancel them at any time.
        </p>
        <Button asChild>
          <Link href="/">Find a room</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="upcoming-heading">
        <h2 id="upcoming-heading" className="text-2xl">
          Coming up <span className="font-normal text-uzh-body">({upcoming.length})</span>
        </h2>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-base text-uzh-body">
            Nothing planned at the moment.{" "}
            <Link href="/" className="uzh-link">
              Book a room
            </Link>
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {upcoming.map((b) => (
              <BookingRow
                key={b.id}
                booking={b}
                busy={busyId === b.id}
                onEdit={() => {
                  setEditError(null);
                  setEditing(b);
                }}
                onCancel={() => setCancelling(b)}
              />
            ))}
          </ul>
        )}
      </section>

      {other.length > 0 && (
        <details className="group">
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-xl font-semibold text-uzh-ink [&::-webkit-details-marker]:hidden">
            <UiChevronDown className="size-5 text-uzh-blue transition-transform group-open:rotate-180" />
            Past, cancelled and declined ({other.length})
          </summary>
          <ul className="mt-4 flex flex-col gap-4">
            {other.map((b) => (
              <BookingRow key={b.id} booking={b} busy={false} />
            ))}
          </ul>
        </details>
      )}

      <EditBookingDialog
        booking={editing}
        mode="own"
        saving={!!editing && busyId === editing.id}
        error={editError}
        onOpenChange={(open) => !open && setEditing(null)}
        onSave={(input) => void saveEdit(input)}
      />

      <Dialog open={!!cancelling} onOpenChange={(open) => !open && setCancelling(null)}>
        <DialogContent className="sm:max-w-lg">
          {cancelling && (
            <>
              <DialogHeader className="pr-24">
                <DialogTitle>Cancel this booking?</DialogTitle>
                <DialogDescription>
                  <strong className="text-uzh-ink">{cancelling.roomName}</strong> on{" "}
                  {format(parseISO(cancelling.date), "EEEE, d MMMM yyyy")}, {cancelling.startTime} to{" "}
                  {cancelling.endTime}.
                </DialogDescription>
              </DialogHeader>
              <p className="text-base text-uzh-ink">
                The room becomes free for others straight away. This can&apos;t be undone — if you
                change your mind, simply book again.
              </p>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setCancelling(null)}>
                  No, keep my booking
                </Button>
                <Button
                  variant="destructive-solid"
                  disabled={busyId === cancelling.id}
                  onClick={() => void cancel(cancelling)}
                >
                  {busyId === cancelling.id ? "Cancelling…" : "Yes, cancel it"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BookingRow({
  booking: b,
  busy,
  onEdit,
  onCancel,
}: {
  booking: AppBooking;
  busy: boolean;
  onEdit?: () => void;
  onCancel?: () => void;
}) {
  const info = STATUS_INFO[b.status];
  return (
    <li className="uzh-card flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
      <BookingDate date={b.date} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={b.status} />
          <span className="text-base font-semibold text-uzh-ink">
            {b.startTime} to {b.endTime}
          </span>
        </div>
        <h3 className="mt-2 text-xl">{b.purpose || b.roomName}</h3>
        {b.purpose && <p className="text-base font-semibold text-uzh-ink">{b.roomName}</p>}
        <p className="mt-1 flex items-start gap-1.5 text-base text-uzh-body">
          <UiPin className="mt-1 size-4 shrink-0 text-uzh-blue" />
          {[b.address, b.building].filter(Boolean).join(" · ")}
          {b.attendees ? ` · ${b.attendees} people` : ""}
        </p>
        <p className="mt-2 text-base text-uzh-ink">{info.forBooker}</p>
        {b.decisionNote && (b.status === "rejected" || b.status === "cancelled" || b.status === "confirmed") && (
          <Callout className="mt-3" title="Message from the room manager">
            {b.decisionNote}
          </Callout>
        )}
      </div>
      {onEdit && onCancel && (
        <div className="flex shrink-0 flex-col gap-2 sm:w-52">
          <Button variant="outline" size="sm" disabled={busy} onClick={onEdit}>
            Change day or time
          </Button>
          <Button variant="destructive" size="sm" disabled={busy} onClick={onCancel}>
            Cancel booking
          </Button>
        </div>
      )}
    </li>
  );
}
