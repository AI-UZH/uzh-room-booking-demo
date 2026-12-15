"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import confetti from "canvas-confetti";
import { format, startOfDay } from "date-fns";
import { toast } from "sonner";
import { createBookingAction } from "@/actions/booking-actions";
import { submitEnquiryAction } from "@/actions/enquiry-actions";
import { DemoAccountsMenu } from "@/components/demo-accounts-menu";
import { EventRequestFields } from "@/components/event-request-fields";
import { Callout, DemoTag, HelpTip, StepNumber } from "@/components/explainer";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  TopicArtificialIntelligence,
  UiArrowRight,
  UiChevronDown,
  UiChevronRight,
  UiClose,
  UiLinkInternal,
  UiPin,
  UiSuccess,
} from "@/components/uzh-icons";
import { friendlyError, isValidEmail, validateBooking } from "@/lib/booking-rules";
import type { BusySlot } from "@/lib/data/booking-types";
import type { AppProfile } from "@/lib/data/profile";
import {
  DEFAULT_EVENT_REQUEST,
  isEventRequestStarted,
  missingEventRequestFields,
  splitFullName,
  type EventRequestDetails,
} from "@/lib/event-request";
import { canApprove } from "@/lib/roles";
import { getRoomGallery } from "@/lib/room-gallery";
import type { Room } from "@/lib/rooms";
import { TIME_BOUNDARIES, TIME_SLOTS, dateKey, isRangeFree, slotState } from "@/lib/schedule";
import { cn } from "@/lib/utils";

interface RoomDetailDialogProps {
  room: Room | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: AppProfile | null;
  /** Occupancy for members; empty for guests. Used to grey out taken times. */
  busySlots: BusySlot[];
  initialDate?: Date;
  initialStartTime?: string;
  /** Called after a booking is created so the caller can refresh availability. */
  onBookingChange?: () => void;
}

const textareaClassName =
  "w-full resize-y border border-input bg-white px-3.5 py-2.5 text-base text-uzh-ink outline-none placeholder:text-uzh-grey-3 focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue";

function launchConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const end = Date.now() + 500;
  const colors = ["#0028a5", "#4ac9e3", "#a4d233", "#ffc845"];
  (function frame() {
    confetti({ particleCount: 3, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors });
    confetti({ particleCount: 3, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

function visualLabel(url: string, index: number): string {
  if (url.toLowerCase().includes("vorne")) return "View from the front";
  if (url.toLowerCase().includes("hinten")) return "View from the back";
  return `360° view ${index + 1}`;
}

export function RoomDetailDialog({ room, open, onOpenChange, ...rest }: RoomDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="gap-0 p-0 sm:max-w-5xl">
        {room && <RoomDetailBody key={room.id} room={room} onClose={() => onOpenChange(false)} {...rest} />}
      </DialogContent>
    </Dialog>
  );
}

function RoomDetailBody({
  room,
  onClose,
  profile,
  busySlots,
  initialDate,
  initialStartTime,
  onBookingChange,
}: Omit<RoomDetailDialogProps, "room" | "open" | "onOpenChange"> & { room: Room; onClose: () => void }) {
  return (
    <>
      <DialogHeader className="sr-only">
        <DialogTitle>{room.name}</DialogTitle>
        <DialogDescription>Photos, details and booking for {room.name}</DialogDescription>
      </DialogHeader>

      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-uzh-light-grey-3 bg-white px-5 py-3 sm:px-8">
        <p className="truncate text-lg font-semibold text-uzh-ink">{room.name}</p>
        <Button variant="outline" size="sm" onClick={onClose}>
          <UiClose className="size-4" />
          Close
        </Button>
      </div>

      <RoomMedia room={room} />

      <div className="grid grid-cols-1 gap-10 p-5 sm:p-8 lg:grid-cols-12">
        <RoomFacts room={room} showEquipment={!!profile} />

        <div className="lg:col-span-6">
          {profile ? (
            <BookingPanel
              room={room}
              profile={profile}
              busySlots={busySlots}
              initialDate={initialDate}
              initialStartTime={initialStartTime}
              onBookingChange={onBookingChange}
              onClose={onClose}
            />
          ) : (
            <GuestPanel room={room} />
          )}

          {profile && canApprove(profile.role) && (
            <p className="mt-6 text-base text-uzh-body">
              <strong className="text-uzh-ink">You are a room manager.</strong> Requests for this
              room appear on your{" "}
              <Link href="/bookings" className="uzh-link">
                Requests page
              </Link>
              .
            </p>
          )}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Photos and 360° views                                               */
/* ------------------------------------------------------------------ */

function RoomMedia({ room }: { room: Room }) {
  const gallery = getRoomGallery(room);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [visual, setVisual] = useState<"photo" | number>("photo");
  const photo = gallery[photoIndex] ?? gallery[0];
  const step = (delta: number) => setPhotoIndex((i) => (i + delta + gallery.length) % gallery.length);

  return (
    <div className="bg-uzh-light-grey-2">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-uzh-light-grey-3">
        {visual === "photo" ? (
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 1024px) 1024px, 100vw"
            className="object-cover"
            priority
          />
        ) : (
          <iframe
            key={room.visual3dUrls[visual]}
            src={room.visual3dUrls[visual]}
            title={`${room.name} — ${visualLabel(room.visual3dUrls[visual], visual)}`}
            className="h-full w-full border-0 bg-uzh-ink"
            allow="accelerometer; gyroscope; fullscreen"
            referrerPolicy="no-referrer-when-downgrade"
          />
        )}
      </div>

      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        {visual === "photo" ? (
          <>
            <p className="text-base text-uzh-ink" aria-live="polite">
              {gallery.length > 1 ? (
                <>
                  <strong>
                    Photo {photoIndex + 1} of {gallery.length}
                  </strong>
                  {photoIndex > 0 && <> · {photo.alt}</>}
                </>
              ) : (
                <>Photo of {room.name}</>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {gallery.length > 1 && (
                <>
                  <Button variant="outline" size="sm" onClick={() => step(-1)}>
                    <UiChevronRight className="size-4 rotate-180" />
                    Previous photo
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => step(1)}>
                    Next photo
                    <UiChevronRight className="size-4" />
                  </Button>
                </>
              )}
              {room.visual3dUrls.length > 0 && (
                <Button size="sm" onClick={() => setVisual(0)}>
                  Look around the room (360°)
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-base text-uzh-ink">
              <strong>360° view.</strong> Drag inside the picture with your mouse or finger to look
              around.
            </p>
            <div className="flex flex-wrap gap-2">
              {room.visual3dUrls.length > 1 &&
                room.visual3dUrls.map((url, i) => (
                  <Button
                    key={url}
                    size="sm"
                    variant={visual === i ? "default" : "outline"}
                    aria-pressed={visual === i}
                    onClick={() => setVisual(i)}
                  >
                    {visualLabel(url, i)}
                  </Button>
                ))}
              <Button asChild variant="outline" size="sm">
                <a href={room.visual3dUrls[visual]} target="_blank" rel="noopener noreferrer">
                  Open in a new window
                  <UiLinkInternal className="size-4" />
                </a>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setVisual("photo")}>
                Back to photos
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Room facts (left column)                                            */
/* ------------------------------------------------------------------ */

function RoomFacts({ room, showEquipment }: { room: Room; showEquipment: boolean }) {
  const details = room.accessibilityDetails ? Object.entries(room.accessibilityDetails) : [];
  const equipment: { label: string; has: boolean }[] = [
    { label: "Projector", has: room.amenities.projector },
    { label: "Whiteboard", has: room.amenities.whiteboard },
    { label: "Video conferencing", has: room.amenities.videoConferencing },
    { label: "Daylight", has: room.amenities.naturalLight },
  ];

  return (
    <div className="flex flex-col gap-8 lg:col-span-6">
      <div>
        {room.roomType && <p className="uzh-kicker mb-1">{room.roomType.name}</p>}
        <h2 className="text-3xl">{room.name}</h2>
        <p className="mt-2 flex items-start gap-2 text-lg text-uzh-ink">
          <UiPin className="mt-1 size-5 shrink-0 text-uzh-blue" />
          <span>
            {room.address} <span className="text-uzh-body">· {room.building}</span>
          </span>
        </p>
        <p className="mt-1 text-lg text-uzh-ink">
          <strong>Seats:</strong> up to {room.capacity} people
        </p>
        {room.description && <p className="mt-4 text-base leading-relaxed text-uzh-body">{room.description}</p>}
      </div>

      <section aria-labelledby="acc-heading">
        <h3 id="acc-heading" className="text-xl">
          Accessibility
        </h3>
        <p className="mt-1 text-base text-uzh-body">
          Checked on site by{" "}
          {room.uniabilityUrl ? (
            <a href={room.uniabilityUrl} target="_blank" rel="noreferrer" className="uzh-link">
              Uniability
            </a>
          ) : (
            "Uniability"
          )}
          , the University of Zurich&apos;s accessibility guide.
        </p>
        <ul className="mt-3 flex flex-col gap-2 text-base text-uzh-ink">
          <FactRow ok={room.accessibility.wheelchairAccessible}>
            {room.accessibility.wheelchairAccessible
              ? "Step-free route from the street to the room"
              : "No step-free route from the street"}
          </FactRow>
          <FactRow ok={room.accessibility.hearingLoop}>
            {room.accessibility.hearingLoop ? "Hearing loop for hearing aids" : "No hearing loop"}
          </FactRow>
          {room.accessibility.stepsInsideRoom !== undefined && (
            <FactRow ok={!room.accessibility.stepsInsideRoom}>
              {room.accessibility.stepsInsideRoom ? "There are steps inside the room" : "No steps inside the room"}
            </FactRow>
          )}
          {typeof room.accessibility.reservedWheelchairSeats === "number" && (
            <FactRow ok>{room.accessibility.reservedWheelchairSeats} places reserved for wheelchair users</FactRow>
          )}
          {typeof room.accessibility.doorWidthCm === "number" && (
            <FactRow ok>Door is {room.accessibility.doorWidthCm} cm wide</FactRow>
          )}
        </ul>
        {room.accessibility.notes && (
          <p className="mt-3 bg-uzh-tint p-4 text-base leading-relaxed text-uzh-ink">{room.accessibility.notes}</p>
        )}
        {details.length > 0 && (
          <details className="group mt-4">
            <summary className="inline-flex cursor-pointer list-none items-center gap-2 font-semibold text-uzh-link hover:underline [&::-webkit-details-marker]:hidden">
              <UiChevronDown className="size-4 transition-transform group-open:rotate-180" />
              Show the full accessibility report ({details.length} details)
            </summary>
            <dl className="mt-3 divide-y divide-uzh-light-grey-3 border border-uzh-light-grey-3 text-base">
              {details.map(([label, value]) => (
                <div key={label} className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:justify-between sm:gap-6">
                  <dt className="text-uzh-body">{label}</dt>
                  <dd className="font-semibold text-uzh-ink sm:text-right">{value || "–"}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </section>

      {showEquipment && (
        <section aria-labelledby="equip-heading">
          <h3 id="equip-heading" className="text-xl">
            Equipment
          </h3>
          <ul className="mt-3 grid grid-cols-1 gap-2 text-base text-uzh-ink sm:grid-cols-2">
            {room.amenities.seatingStyle.length > 0 && (
              <FactRow ok>Seating: {room.amenities.seatingStyle.join(", ")}</FactRow>
            )}
            {equipment.map((e) => (
              <FactRow key={e.label} ok={e.has}>
                {e.has ? e.label : `No ${e.label.toLowerCase()}`}
              </FactRow>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function FactRow({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      {ok ? (
        <UiSuccess className="mt-0.5 size-5 shrink-0 text-uzh-apple-5" aria-label="Yes" />
      ) : (
        <span
          aria-label="No"
          className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-uzh-grey-3 text-xs font-bold leading-none text-uzh-grey-3"
        >
          –
        </span>
      )}
      <span className={ok ? "" : "text-uzh-body"}>{children}</span>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Booking (members)                                                   */
/* ------------------------------------------------------------------ */

interface BookingPanelProps {
  room: Room;
  profile: AppProfile;
  busySlots: BusySlot[];
  initialDate?: Date;
  initialStartTime?: string;
  onBookingChange?: () => void;
  onClose: () => void;
}

interface DoneState {
  status: "pending" | "confirmed";
  date: Date;
  start: string;
  end: string;
}

function BookingPanel({
  room,
  profile,
  busySlots,
  initialDate,
  initialStartTime,
  onBookingChange,
  onClose,
}: BookingPanelProps) {
  const today = startOfDay(new Date());
  const [date, setDate] = useState<Date>(() =>
    initialDate && initialDate >= today ? startOfDay(initialDate) : today,
  );
  const key = dateKey(date);
  const [start, setStart] = useState<string | null>(() =>
    initialStartTime && slotState(busySlots, room.id, key, initialStartTime) === "free" ? initialStartTime : null,
  );
  const [end, setEnd] = useState<string | null>(() => {
    if (!initialStartTime) return null;
    const i = TIME_BOUNDARIES.indexOf(initialStartTime);
    return i >= 0 ? TIME_BOUNDARIES[i + 1] ?? null : null;
  });
  const [attendees, setAttendees] = useState("");
  const [purpose, setPurpose] = useState("");
  const [eventRequest, setEventRequest] = useState<EventRequestDetails>(() => {
    const { firstName, lastName } = splitFullName(profile.fullName);
    return { ...DEFAULT_EVENT_REQUEST, contactFirstName: firstName, contactName: lastName, contactEmail: profile.email };
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<DoneState | null>(null);

  // End times: every hour after the start, as long as the room stays free.
  const endOptions = useMemo(() => {
    if (!start) return [];
    const out: string[] = [];
    for (const t of TIME_BOUNDARIES) {
      if (t <= start) continue;
      if (!isRangeFree(busySlots, room.id, key, start, t)) break;
      out.push(t);
    }
    return out;
  }, [start, busySlots, room.id, key]);

  const freeCount = TIME_SLOTS.filter((t) => slotState(busySlots, room.id, key, t) === "free").length;

  const chooseDate = (d: Date | undefined) => {
    if (!d) return;
    setDate(d);
    setStart(null);
    setEnd(null);
    setError(null);
  };

  const chooseStart = (t: string) => {
    setStart(t);
    setError(null);
    const i = TIME_BOUNDARIES.indexOf(t);
    const oneHourLater = TIME_BOUNDARIES[i + 1] ?? null;
    // Keep the chosen end time if it still works, otherwise default to one hour.
    setEnd((prev) => (prev && prev > t && isRangeFree(busySlots, room.id, key, t, prev) ? prev : oneHourLater));
  };

  const submit = async () => {
    if (!start || !end) return;
    const people = attendees.trim() ? Number(attendees) : null;
    const invalid = validateBooking({ date: key, startTime: start, endTime: end, attendees: people, capacity: room.capacity });
    if (invalid) {
      setError(invalid);
      return;
    }
    const withEventRequest = isEventRequestStarted(eventRequest);
    if (withEventRequest) {
      const missing = missingEventRequestFields(eventRequest);
      if (missing.length > 0) {
        setError(`The official event request is almost complete. Still missing: ${missing.join(", ")}.`);
        return;
      }
    }

    setSending(true);
    setError(null);
    const result = await createBookingAction({
      roomId: room.id,
      date: key,
      startTime: start,
      endTime: end,
      attendees: people,
      purpose: purpose.trim() || null,
      eventRequest: withEventRequest ? eventRequest : null,
    });
    setSending(false);
    if (result.error) {
      setError(friendlyError(result.error));
      return;
    }
    const status = result.status === "pending" ? "pending" : "confirmed";
    setDone({ status, date, start, end });
    onBookingChange?.();
    if (status === "confirmed") launchConfetti();
    toast.success(status === "pending" ? "Demo request sent" : "Demo booking confirmed", {
      description: `${room.name} · ${format(date, "EEEE, d MMMM")} · ${start}–${end}. This is a demo — no real room was reserved.`,
    });
  };

  if (done) {
    return <BookingDone room={room} done={done} email={profile.email} onAnother={() => { setDone(null); setStart(null); setEnd(null); }} onClose={onClose} />;
  }

  return (
    <section aria-labelledby="book-heading" className="uzh-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="book-heading" className="text-2xl">
          Book this room
        </h3>
        <DemoTag />
      </div>

      {room.requiresApproval ? (
        <Callout tone="warning" className="mt-4" title="This room needs approval">
          A room manager checks every request for this room. You&apos;ll get an email with their
          answer — until then, your booking shows as “Waiting for approval”.
        </Callout>
      ) : (
        <Callout tone="good" className="mt-4" title="Confirmed straight away">
          If the time is free, your booking is confirmed immediately and you receive an email.
        </Callout>
      )}

      {/* Step 1: day */}
      <div className="mt-6">
        <h4 className="flex items-center gap-3 text-lg">
          <StepNumber n={1} />
          Choose a day
        </h4>
        <div className="mt-3 flex justify-center border border-uzh-light-grey-3 sm:justify-start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={chooseDate}
            disabled={{ before: today }}
            defaultMonth={date}
            required
          />
        </div>
        <p className="mt-2 text-base text-uzh-ink">
          Chosen: <strong>{format(date, "EEEE, d MMMM yyyy")}</strong>
          {" · "}
          {freeCount === 0 ? "no free hours left on this day" : `${freeCount} free ${freeCount === 1 ? "hour" : "hours"}`}
        </p>
      </div>

      {/* Step 2: start */}
      <div className="mt-8">
        <h4 className="flex items-center gap-3 text-lg">
          <StepNumber n={2} active={freeCount > 0} />
          Choose a start time
        </h4>
        {freeCount === 0 ? (
          <p className="mt-3 bg-uzh-light-grey-2 p-4 text-base text-uzh-ink">
            This room is fully booked on this day. Please choose another day above.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {TIME_SLOTS.map((t) => {
              const state = slotState(busySlots, room.id, key, t);
              const selected = start === t;
              return (
                <button
                  key={t}
                  type="button"
                  disabled={state !== "free"}
                  aria-pressed={selected}
                  onClick={() => chooseStart(t)}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center border-2 text-base font-semibold transition-colors",
                    selected
                      ? "border-uzh-blue bg-uzh-blue text-white"
                      : state === "free"
                        ? "border-uzh-light-grey-5 bg-white text-uzh-ink hover:border-uzh-blue"
                        : "cursor-not-allowed border-transparent bg-uzh-light-grey-2 text-uzh-grey-3",
                  )}
                >
                  {t}
                  {state !== "free" && (
                    <span className="text-xs font-normal">{state === "taken" ? "taken" : "passed"}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 3: end */}
      <div className="mt-8">
        <h4 className="flex items-center gap-3 text-lg">
          <StepNumber n={3} active={!!start} />
          Until when?
        </h4>
        {start ? (
          <>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {endOptions.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={end === t}
                  onClick={() => setEnd(t)}
                  className={cn(
                    "min-h-14 border-2 text-base font-semibold transition-colors",
                    end === t
                      ? "border-uzh-blue bg-uzh-blue text-white"
                      : "border-uzh-light-grey-5 bg-white text-uzh-ink hover:border-uzh-blue",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            {endOptions.length > 0 && endOptions[endOptions.length - 1] !== "18:00" && (
              <p className="mt-2 text-sm text-uzh-body">
                The room is taken from {endOptions[endOptions.length - 1]}, so later end times aren&apos;t shown.
              </p>
            )}
          </>
        ) : (
          <p className="mt-3 text-base text-uzh-body">Choose a start time first.</p>
        )}
      </div>

      {/* Step 4: details */}
      <div className="mt-8">
        <h4 className="flex items-center gap-3 text-lg">
          <StepNumber n={4} active={!!end} />
          A few details <span className="font-normal text-uzh-body">(optional)</span>
        </h4>
        <div className="mt-3 flex flex-col gap-4">
          <div>
            <label htmlFor="book-purpose" className="mb-1.5 block text-base font-semibold text-uzh-ink">
              What is the booking for?
            </label>
            <Input
              id="book-purpose"
              value={purpose}
              maxLength={200}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Team meeting, thesis defence"
              aria-describedby="book-purpose-hint"
            />
            <p id="book-purpose-hint" className="mt-1 text-sm text-uzh-body">
              Used as the title in your confirmation email and calendar entry.
            </p>
          </div>
          <div>
            <label htmlFor="book-attendees" className="mb-1.5 block text-base font-semibold text-uzh-ink">
              How many people are coming?
            </label>
            <Input
              id="book-attendees"
              type="number"
              inputMode="numeric"
              min={1}
              max={room.capacity}
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              placeholder={`up to ${room.capacity}`}
              className="max-w-48"
            />
          </div>
          <details className="group border border-uzh-light-grey-3">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold text-uzh-link [&::-webkit-details-marker]:hidden">
              <UiChevronDown className="size-4 transition-transform group-open:rotate-180" />
              Official event? Add the Campus Culture request form
              {isEventRequestStarted(eventRequest) && <span className="uzh-tag bg-uzh-tint text-uzh-blue">started</span>}
            </summary>
            <div className="border-t border-uzh-light-grey-3 p-4">
              <EventRequestFields value={eventRequest} onChange={setEventRequest} />
            </div>
          </details>
        </div>
      </div>

      {/* Summary + send */}
      <div className="mt-8 border-t border-uzh-light-grey-3 pt-6">
        <h4 className="flex items-center gap-3 text-lg">
          <StepNumber n={5} active={!!end} />
          Check and send
        </h4>
        {start && end ? (
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 bg-uzh-tint p-4 text-base">
            <dt className="text-uzh-body">Room</dt>
            <dd className="font-semibold text-uzh-ink">{room.name}</dd>
            <dt className="text-uzh-body">Day</dt>
            <dd className="font-semibold text-uzh-ink">{format(date, "EEEE, d MMMM yyyy")}</dd>
            <dt className="text-uzh-body">Time</dt>
            <dd className="font-semibold text-uzh-ink">
              {start} to {end}
            </dd>
            <dt className="text-uzh-body">Booked by</dt>
            <dd className="font-semibold text-uzh-ink">{profile.fullName || profile.email}</dd>
          </dl>
        ) : (
          <p className="mt-3 text-base text-uzh-body">Once you have chosen a day and a time, a summary appears here.</p>
        )}

        {error && (
          <Callout tone="important" className="mt-4" title="Something needs your attention">
            {error}
          </Callout>
        )}

        <Button className="mt-5 w-full" size="lg" disabled={!start || !end || sending} onClick={() => void submit()}>
          {sending ? "Sending…" : room.requiresApproval ? "Send demo request" : "Book now (demo)"}
          {!sending && <UiArrowRight className="size-5" />}
        </Button>
        <p className="mt-3 text-sm text-uzh-body">
          <strong className="text-uzh-ink">This is a demo booking.</strong> Nothing is reserved in the
          real UZH system. You will receive a demo email at {profile.email}.
        </p>
        <HelpTip className="mt-3" question="Can I change or cancel it later?">
          Yes. Go to <strong>My bookings</strong> at the top of the page. There you can change the
          day and time or cancel the booking with one click.
        </HelpTip>
      </div>
    </section>
  );
}

function BookingDone({
  room,
  done,
  email,
  onAnother,
  onClose,
}: {
  room: Room;
  done: DoneState;
  email: string;
  onAnother: () => void;
  onClose: () => void;
}) {
  const pending = done.status === "pending";
  return (
    <section aria-live="polite" className="uzh-card p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <UiSuccess className={cn("size-10 shrink-0", pending ? "text-uzh-gold-5" : "text-uzh-apple-5")} />
        <h3 className="text-2xl">{pending ? "Your demo request has been sent" : "Your demo booking is confirmed"}</h3>
      </div>

      <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 bg-uzh-tint p-4 text-base">
        <dt className="text-uzh-body">Room</dt>
        <dd className="font-semibold text-uzh-ink">{room.name}</dd>
        <dt className="text-uzh-body">Day</dt>
        <dd className="font-semibold text-uzh-ink">{format(done.date, "EEEE, d MMMM yyyy")}</dd>
        <dt className="text-uzh-body">Time</dt>
        <dd className="font-semibold text-uzh-ink">
          {done.start} to {done.end}
        </dd>
        <dt className="text-uzh-body">Status</dt>
        <dd className="font-semibold text-uzh-ink">{pending ? "Waiting for approval" : "Confirmed"}</dd>
      </dl>

      <h4 className="mt-6 text-lg">What happens next?</h4>
      <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-6 text-base text-uzh-ink">
        {pending ? (
          <>
            <li>A room manager looks at your request (in the demo, anyone can try this role).</li>
            <li>You receive an email at {email} as soon as it is approved or declined.</li>
            <li>You can follow the status at any time under “My bookings”.</li>
          </>
        ) : (
          <>
            <li>A demo confirmation email is on its way to {email} — check your spam folder if it doesn&apos;t arrive.</li>
            <li>The email contains a calendar file you can add to Outlook, Google or Apple Calendar.</li>
            <li>You can change or cancel the booking under “My bookings”.</li>
          </>
        )}
      </ol>

      <Callout tone="demo" icon={TopicArtificialIntelligence} className="mt-6" title="Remember: this was a demo booking">
        No room has actually been reserved and nobody needs to do anything. This app was built with
        the help of AI to show what modern software development can achieve at UZH.
      </Callout>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button asChild>
          <Link href="/my-bookings">Go to my bookings</Link>
        </Button>
        <Button variant="outline" onClick={onAnother}>
          Book another time
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Guests (not logged in)                                              */
/* ------------------------------------------------------------------ */

function GuestPanel({ room }: { room: Room }) {
  const [mode, setMode] = useState<"intro" | "form" | "sent">("intro");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (!name.trim()) return setError("Please tell us your name.");
    if (!isValidEmail(email)) return setError("Please check your email address — it doesn't look complete.");
    if (message.trim().length < 5) return setError("Please write a short message so we know what you need.");
    setSending(true);
    setError(null);
    const { error: err } = await submitEnquiryAction({ roomId: room.id, name, email, message });
    setSending(false);
    if (err) return setError(err);
    setMode("sent");
    toast.success("Demo message sent", { description: "In this demo, a room manager can now read it on the Requests page." });
  };

  if (mode === "sent") {
    return (
      <section aria-live="polite" className="uzh-card p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <UiSuccess className="size-10 shrink-0 text-uzh-apple-5" />
          <h3 className="text-2xl">Thank you — your message has arrived</h3>
        </div>
        <p className="mt-4 text-base text-uzh-ink">
          In a real system, the room team would now reply to {email}. In this demo, your message
          appears on the room managers&apos; <strong>Requests</strong> page, where you can see it by
          trying the “Approver” demo account.
        </p>
        <Callout tone="demo" icon={TopicArtificialIntelligence} className="mt-5" title="This was a demo message">
          Nobody from UZH will contact you about it. The app was built with the help of AI to show
          what&apos;s possible.
        </Callout>
      </section>
    );
  }

  if (mode === "form") {
    return (
      <section aria-labelledby="contact-heading" className="uzh-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="contact-heading" className="text-2xl">
            Ask about this room
          </h3>
          <DemoTag />
        </div>
        <p className="mt-2 text-base text-uzh-body">
          Tell us who you are and when you would like to use {room.name}. A room manager will get
          back to you.
        </p>
        <div className="mt-5 flex flex-col gap-4">
          <div>
            <label htmlFor="contact-name" className="mb-1.5 block text-base font-semibold text-uzh-ink">
              Your name
            </label>
            <Input id="contact-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="contact-email" className="mb-1.5 block text-base font-semibold text-uzh-ink">
              Your email address
            </label>
            <Input
              id="contact-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>
          <div>
            <label htmlFor="contact-message" className="mb-1.5 block text-base font-semibold text-uzh-ink">
              Your message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`For example: I'd like to use ${room.name} on 12 March from 14:00 to 16:00 for about 40 people.`}
              className={textareaClassName}
            />
          </div>
        </div>
        {error && (
          <Callout tone="important" className="mt-4">
            {error}
          </Callout>
        )}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Button disabled={sending} onClick={() => void send()}>
            {sending ? "Sending…" : "Send message (demo)"}
          </Button>
          <Button variant="ghost" onClick={() => setMode("intro")}>
            Back
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="guest-heading" className="uzh-card p-5 sm:p-6">
      <h3 id="guest-heading" className="text-2xl">
        Would you like to book this room?
      </h3>
      <p className="mt-2 text-base leading-relaxed text-uzh-body">
        Free times and booking are shown to people who are logged in — at the university, that means
        staff and students. You have three options:
      </p>
      <ol className="mt-5 flex flex-col gap-5">
        <li className="flex gap-3">
          <StepNumber n={1} />
          <div className="flex-1">
            <p className="font-semibold text-uzh-ink">Try it straight away with a demo account</p>
            <p className="text-base text-uzh-body">One click, no email or password needed.</p>
            <DemoAccountsMenu currentRole="external" className="mt-2" />
          </div>
        </li>
        <li className="flex gap-3">
          <StepNumber n={2} />
          <div className="flex-1">
            <p className="font-semibold text-uzh-ink">Log in or create your own account</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/signup">Create an account</Link>
              </Button>
            </div>
          </div>
        </li>
        <li className="flex gap-3">
          <StepNumber n={3} />
          <div className="flex-1">
            <p className="font-semibold text-uzh-ink">Not from UZH? Send a question instead</p>
            <Button size="sm" variant="outline" className="mt-2" onClick={() => setMode("form")}>
              Write to the room team
            </Button>
          </div>
        </li>
      </ol>
    </section>
  );
}

