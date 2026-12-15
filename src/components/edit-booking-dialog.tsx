"use client";

import { useState } from "react";
import { parseISO } from "date-fns";
import { BookingScheduleFields } from "@/components/booking-schedule-fields";
import { Callout } from "@/components/explainer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { validateBooking } from "@/lib/booking-rules";
import type { AppBooking } from "@/lib/data/booking-types";
import { dateKey } from "@/lib/schedule";

export interface ScheduleChange {
  date: string;
  startTime: string;
  endTime: string;
  attendees: number | null;
  purpose: string | null;
}

interface EditBookingDialogProps {
  booking: AppBooking | null;
  /** "own": the booker edits their booking. "manager": an admin moves someone else's booking. */
  mode: "own" | "manager";
  saving: boolean;
  error?: string | null;
  onOpenChange: (open: boolean) => void;
  onSave: (input: ScheduleChange) => void;
}

/** Change the day, time, number of people or purpose of a booking. */
export function EditBookingDialog({ booking, mode, saving, error, onOpenChange, onSave }: EditBookingDialogProps) {
  return (
    <Dialog open={!!booking} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {booking && (
          <EditBookingForm
            key={booking.id}
            booking={booking}
            mode={mode}
            saving={saving}
            serverError={error ?? null}
            onSave={onSave}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditBookingForm({
  booking,
  mode,
  saving,
  serverError,
  onSave,
  onCancel,
}: {
  booking: AppBooking;
  mode: "own" | "manager";
  saving: boolean;
  serverError: string | null;
  onSave: (input: ScheduleChange) => void;
  onCancel: () => void;
}) {
  const [date, setDate] = useState<Date>(parseISO(booking.date));
  const [startTime, setStartTime] = useState(booking.startTime);
  const [endTime, setEndTime] = useState(booking.endTime);
  const [attendees, setAttendees] = useState(booking.attendees != null ? String(booking.attendees) : "");
  const [purpose, setPurpose] = useState(booking.purpose ?? "");
  const [localError, setLocalError] = useState<string | null>(null);

  const save = () => {
    const input: ScheduleChange = {
      date: dateKey(date),
      startTime,
      endTime,
      attendees: attendees.trim() ? Number(attendees) : null,
      purpose: purpose.trim() || null,
    };
    const invalid = validateBooking({ ...input, capacity: booking.capacity, allowPast: mode === "manager" });
    if (invalid) {
      setLocalError(invalid);
      return;
    }
    setLocalError(null);
    onSave(input);
  };

  const error = localError ?? serverError;

  return (
    <>
      <DialogHeader className="pr-24">
        <DialogTitle>{mode === "own" ? "Change your booking" : "Move this booking"}</DialogTitle>
        <DialogDescription>
          {booking.roomName}
          {mode === "manager" && <> · booked by {booking.bookedByName || booking.bookedByEmail}</>}
        </DialogDescription>
      </DialogHeader>

      {mode === "own" ? (
        <Callout title="Good to know">
          Changes are saved as soon as you press “Save changes”, and you receive a new email.
          {booking.status === "confirmed" && " If this room needs approval, a room manager has to approve the new time again."}
        </Callout>
      ) : (
        <Callout title="The person will be told">
          They receive an email with the new day and time, and the old time in brackets.
        </Callout>
      )}

      <BookingScheduleFields
        roomId={booking.roomId}
        original={{ date: booking.date, startTime: booking.startTime, endTime: booking.endTime }}
        date={date}
        onDateChange={setDate}
        startTime={startTime}
        endTime={endTime}
        onStartTimeChange={setStartTime}
        onEndTimeChange={setEndTime}
        attendees={attendees}
        onAttendeesChange={setAttendees}
        purpose={purpose}
        onPurposeChange={setPurpose}
        capacity={booking.capacity}
        disablePastDates={mode === "own"}
      />

      {error && (
        <Callout tone="important" title="This didn't work">
          {error}
        </Callout>
      )}

      <DialogFooter>
        <Button variant="ghost" onClick={onCancel} disabled={saving}>
          Don&apos;t change anything
        </Button>
        <Button disabled={saving} onClick={save}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </DialogFooter>
    </>
  );
}
