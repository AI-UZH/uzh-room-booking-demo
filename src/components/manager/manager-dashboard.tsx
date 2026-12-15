"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { adminUpdateBookingAction, cancelBookingAction, decideBookingAction } from "@/actions/booking-actions";
import { StatusBadge } from "@/components/booking-status-badge";
import { EditBookingDialog, type ScheduleChange } from "@/components/edit-booking-dialog";
import { Callout } from "@/components/explainer";
import { FilterPillGroup } from "@/components/filter-pill-group";
import { BookingDetailsDialog } from "@/components/manager/booking-details-dialog";
import { EnquiriesPanel } from "@/components/manager/enquiries-panel";
import { relativeDay } from "@/components/manager/format";
import { ReasonDialog, type ReasonDialogConfig } from "@/components/manager/reason-dialog";
import { RequestCard } from "@/components/manager/request-card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TopicCalendar, TopicHandshake, UiSearch } from "@/components/uzh-icons";
import { isInPast, zurichNow } from "@/lib/booking-rules";
import type { AppBooking, BookingStatus } from "@/lib/data/booking-types";
import type { AppEnquiry, EnquiryStatus } from "@/lib/data/enquiries";
import { canManageRooms, type ViewerRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

type Tab = "waiting" | "upcoming" | "all" | "questions";

interface ManagerDashboardProps {
  initialBookings: AppBooking[];
  initialEnquiries: AppEnquiry[];
  viewerRole: ViewerRole;
  viewerName: string;
}

const isActive = (b: AppBooking) => b.status === "pending" || b.status === "confirmed";
const byTime = (a: AppBooking, b: AppBooking) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);

/**
 * The room managers' workspace. Built around one question — "what needs me
 * right now?" — so requests waiting for a decision come first, as cards with
 * big Approve / Decline buttons, and everything else is one tab away.
 */
export function ManagerDashboard({ initialBookings, initialEnquiries, viewerRole, viewerName }: ManagerDashboardProps) {
  const router = useRouter();

  // Local copies for instant feedback; re-synced whenever the server sends fresh data.
  const [bookings, setBookings] = useState(initialBookings);
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [seen, setSeen] = useState({ initialBookings, initialEnquiries });
  if (seen.initialBookings !== initialBookings || seen.initialEnquiries !== initialEnquiries) {
    setSeen({ initialBookings, initialEnquiries });
    setBookings(initialBookings);
    setEnquiries(initialEnquiries);
  }

  const canMove = canManageRooms(viewerRole);
  const pending = useMemo(() => bookings.filter((b) => b.status === "pending").sort(byTime), [bookings]);
  const [tab, setTab] = useState<Tab>(pending.length > 0 ? "waiting" : "upcoming");

  const [details, setDetails] = useState<AppBooking | null>(null);
  const [moving, setMoving] = useState<AppBooking | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [reason, setReason] = useState<{ booking: AppBooking; kind: "decline" | "cancel" } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const today = zurichNow().date;
  const upcoming = useMemo(
    () => bookings.filter((b) => isActive(b) && !isInPast(b.date, b.endTime)).sort(byTime),
    [bookings],
  );
  const todayCount = upcoming.filter((b) => b.date === today).length;
  const newQuestions = enquiries.filter((e) => e.status === "new").length;

  const patch = (id: string, changes: Partial<AppBooking>) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...changes } : b)));
    setDetails((d) => (d && d.id === id ? { ...d, ...changes } : d));
  };

  const person = (b: AppBooking) => b.bookedByName || b.bookedByEmail;

  const approve = async (b: AppBooking) => {
    setBusyId(b.id);
    const { error } = await decideBookingAction({ bookingId: b.id, status: "confirmed" });
    setBusyId(null);
    if (error) {
      toast.error("This request couldn't be approved", { description: error });
      router.refresh();
      return;
    }
    patch(b.id, { status: "confirmed", decidedByName: viewerName, decidedAt: new Date().toISOString(), decisionNote: null });
    toast.success(`Approved: ${b.roomName}, ${format(parseISO(b.date), "d MMMM")}`, {
      description: `${person(b)} receives a confirmation email (demo).`,
    });
    router.refresh();
  };

  const confirmReason = async (note: string) => {
    if (!reason) return;
    const { booking: b, kind } = reason;
    setBusyId(b.id);
    const { error } =
      kind === "decline"
        ? await decideBookingAction({ bookingId: b.id, status: "rejected", note })
        : await cancelBookingAction(b.id, note);
    setBusyId(null);
    if (error) {
      toast.error(kind === "decline" ? "This request couldn't be declined" : "This booking couldn't be cancelled", {
        description: error,
      });
      router.refresh();
      return;
    }
    const status: BookingStatus = kind === "decline" ? "rejected" : "cancelled";
    patch(b.id, {
      status,
      decisionNote: note.trim() || null,
      ...(kind === "decline" ? { decidedByName: viewerName, decidedAt: new Date().toISOString() } : {}),
    });
    setReason(null);
    toast.success(kind === "decline" ? "Request declined" : "Booking cancelled", {
      description: `${person(b)} is informed by email (demo).`,
    });
    router.refresh();
  };

  const saveMove = async (input: ScheduleChange) => {
    if (!moving) return;
    setBusyId(moving.id);
    setMoveError(null);
    const { error } = await adminUpdateBookingAction({ bookingId: moving.id, ...input });
    setBusyId(null);
    if (error) {
      setMoveError(error);
      return;
    }
    patch(moving.id, { ...input, modifiedByName: viewerName, modifiedAt: new Date().toISOString() });
    toast.success("Booking moved", { description: `${person(moving)} receives an email with the new time (demo).` });
    setMoving(null);
    router.refresh();
  };

  const actions = {
    onApprove: (b: AppBooking) => void approve(b),
    onDecline: (b: AppBooking) => setReason({ booking: b, kind: "decline" }),
    onCancel: (b: AppBooking) => setReason({ booking: b, kind: "cancel" }),
    onMove: canMove
      ? (b: AppBooking) => {
          setMoveError(null);
          setDetails(null);
          setMoving(b);
        }
      : undefined,
  };

  const reasonConfig: ReasonDialogConfig | null = reason
    ? reason.kind === "decline"
      ? {
          title: "Decline this request?",
          description: (
            <>
              {reason.booking.roomName}, {format(parseISO(reason.booking.date), "EEEE, d MMMM")}, {reason.booking.startTime}–
              {reason.booking.endTime}, requested by {person(reason.booking)}. They will receive an email.
            </>
          ),
          confirmLabel: "Decline request",
          tone: "danger",
          placeholder: "A short, friendly reason helps the person find an alternative.",
          suggestions: [
            "The room is needed for another event at this time.",
            "This room is too large for your group — please book a smaller room.",
            "Please send us more details about the event first.",
          ],
        }
      : {
          title: "Cancel this booking?",
          description: (
            <>
              {reason.booking.roomName}, {format(parseISO(reason.booking.date), "EEEE, d MMMM")}, {reason.booking.startTime}–
              {reason.booking.endTime}, booked by {person(reason.booking)}. The room becomes free again and they
              receive an email.
            </>
          ),
          confirmLabel: "Cancel booking",
          tone: "danger",
          placeholder: "Let the person know why, and what they can do instead.",
          suggestions: [
            "The room is unexpectedly unavailable (maintenance).",
            "The room is needed for a university event — sorry for the inconvenience.",
          ],
        }
    : null;

  return (
    <div className="flex flex-col gap-8">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiTile label="Waiting for your decision" value={pending.length} highlight={pending.length > 0} onClick={() => setTab("waiting")} />
        <KpiTile label="Bookings today" value={todayCount} onClick={() => setTab("upcoming")} />
        <KpiTile label="Upcoming bookings" value={upcoming.length} onClick={() => setTab("upcoming")} />
        <KpiTile label="New questions from guests" value={newQuestions} highlight={newQuestions > 0} onClick={() => setTab("questions")} />
      </dl>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="gap-8">
        <TabsList aria-label="Sections">
          <TabsTrigger value="waiting">
            Waiting for you
            <Count n={pending.length} strong />
          </TabsTrigger>
          <TabsTrigger value="upcoming">Coming up</TabsTrigger>
          <TabsTrigger value="all">All bookings</TabsTrigger>
          <TabsTrigger value="questions">
            Questions
            <Count n={newQuestions} strong />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="waiting" className="mt-0">
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
            <div className="xl:col-span-8">
              {pending.length === 0 ? (
                <div className="flex flex-col items-center gap-3 bg-uzh-tint px-6 py-16 text-center">
                  <TopicHandshake className="size-14 text-uzh-blue" />
                  <h2 className="text-2xl">All done — nothing is waiting for you</h2>
                  <p className="max-w-md text-base text-uzh-body">
                    New requests for rooms that need approval will appear here. Tip: log in as a
                    member and book the Aula to try it out.
                  </p>
                </div>
              ) : (
                <>
                  <h2 className="text-2xl">
                    {pending.length} {pending.length === 1 ? "request is" : "requests are"} waiting — soonest first
                  </h2>
                  <ul className="mt-4 flex flex-col gap-4">
                    {pending.map((b) => (
                      <RequestCard
                        key={b.id}
                        booking={b}
                        busy={busyId === b.id}
                        onApprove={() => void approve(b)}
                        onDecline={() => setReason({ booking: b, kind: "decline" })}
                        onDetails={() => setDetails(b)}
                      />
                    ))}
                  </ul>
                </>
              )}
            </div>
            <aside className="flex flex-col gap-4 xl:col-span-4">
              <Callout title="How to decide">
                <ul className="mt-1 flex list-disc flex-col gap-1.5 pl-5">
                  <li>Do the number of people and the room size fit together?</li>
                  <li>For official events, check the form: external guests, food and drinks, speakers.</li>
                  <li>
                    <strong>Approve</strong> confirms at once. <strong>Decline</strong> asks you for a
                    short reason, which is included in the email.
                  </li>
                  <li>Two bookings can never overlap — the system checks that for you.</li>
                </ul>
              </Callout>
              <Callout tone="demo" title="Demo">
                Decisions here only affect demo bookings. The person who booked receives a demo email.
              </Callout>
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="upcoming" className="mt-0">
          <Agenda bookings={upcoming} onOpen={setDetails} />
        </TabsContent>

        <TabsContent value="all" className="mt-0">
          <AllBookings bookings={bookings} onOpen={setDetails} />
        </TabsContent>

        <TabsContent value="questions" className="mt-0">
          <EnquiriesPanel
            enquiries={enquiries}
            onChange={(id: string, status: EnquiryStatus) =>
              setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)))
            }
          />
        </TabsContent>
      </Tabs>

      <BookingDetailsDialog
        booking={details}
        onOpenChange={(open) => !open && setDetails(null)}
        actions={{
          ...actions,
          onDecline: (b) => {
            setDetails(null);
            actions.onDecline(b);
          },
          onCancel: (b) => {
            setDetails(null);
            actions.onCancel(b);
          },
        }}
        busy={!!details && busyId === details.id}
      />

      <ReasonDialog
        config={reasonConfig}
        open={!!reason}
        busy={!!reason && busyId === reason.booking.id}
        onOpenChange={(open) => !open && setReason(null)}
        onConfirm={(note) => void confirmReason(note)}
      />

      <EditBookingDialog
        booking={moving}
        mode="manager"
        saving={!!moving && busyId === moving.id}
        error={moveError}
        onOpenChange={(open) => !open && setMoving(null)}
        onSave={(input) => void saveMove(input)}
      />
    </div>
  );
}

function Count({ n, strong }: { n: number; strong?: boolean }) {
  if (n === 0) return null;
  return (
    <span
      className={cn(
        "inline-flex min-w-6 items-center justify-center rounded-full px-1.5 text-sm font-bold",
        strong ? "bg-uzh-blue text-white" : "bg-uzh-light-grey-2 text-uzh-ink",
      )}
    >
      {n}
    </span>
  );
}

function KpiTile({ label, value, highlight, onClick }: { label: string; value: number; highlight?: boolean; onClick: () => void }) {
  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex h-full w-full flex-col items-start gap-1 border-2 p-5 text-left transition-colors hover:border-uzh-blue",
          highlight ? "border-uzh-blue bg-uzh-tint" : "border-uzh-light-grey-3 bg-white",
        )}
      >
        <dd className="text-4xl font-bold leading-none text-uzh-blue">{value}</dd>
        <dt className="text-base font-semibold text-uzh-ink">{label}</dt>
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Coming up: an agenda grouped by day                                 */
/* ------------------------------------------------------------------ */

function Agenda({ bookings, onOpen }: { bookings: AppBooking[]; onOpen: (b: AppBooking) => void }) {
  const days = useMemo(() => {
    const map = new Map<string, AppBooking[]>();
    for (const b of bookings) map.set(b.date, [...(map.get(b.date) ?? []), b]);
    return [...map.entries()];
  }, [bookings]);

  if (days.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 bg-uzh-tint px-6 py-16 text-center">
        <TopicCalendar className="size-14 text-uzh-blue" />
        <h2 className="text-2xl">No upcoming bookings</h2>
        <p className="text-base text-uzh-body">Confirmed and waiting bookings will be listed here, day by day.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <p className="text-base text-uzh-body">
        All confirmed bookings and open requests from today onwards. Choose a booking to see all
        details, move it or cancel it.
      </p>
      {days.map(([date, list]) => (
        <section key={date} aria-labelledby={`day-${date}`}>
          <h2 id={`day-${date}`} className="flex flex-wrap items-baseline gap-x-3 border-b-2 border-uzh-blue pb-2 text-xl">
            {relativeDay(date)}
            <span className="text-base font-normal text-uzh-body">{format(parseISO(date), "EEEE, d MMMM yyyy")}</span>
          </h2>
          <ul className="divide-y divide-uzh-light-grey-3">
            {list.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => onOpen(b)}
                  className="grid w-full grid-cols-1 gap-2 px-2 py-4 text-left transition-colors hover:bg-uzh-tint sm:grid-cols-12 sm:items-center"
                >
                  <span className="text-lg font-semibold text-uzh-ink sm:col-span-2">
                    {b.startTime}–{b.endTime}
                  </span>
                  <span className="sm:col-span-4">
                    <span className="block font-semibold text-uzh-ink">{b.purpose || b.roomName}</span>
                    {b.purpose && <span className="block text-base text-uzh-body">{b.roomName}</span>}
                  </span>
                  <span className="text-base text-uzh-ink sm:col-span-3">{b.bookedByName || b.bookedByEmail}</span>
                  <span className="sm:col-span-2">
                    <StatusBadge status={b.status} />
                  </span>
                  <span className="font-semibold text-uzh-link sm:col-span-1 sm:text-right">Open</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* All bookings: search + filters + table                              */
/* ------------------------------------------------------------------ */

function AllBookings({ bookings, onOpen }: { bookings: AppBooking[]; onOpen: (b: AppBooking) => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | BookingStatus>("all");
  const [when, setWhen] = useState<"upcoming" | "past" | "all">("upcoming");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = bookings.filter((b) => {
      if (status !== "all" && b.status !== status) return false;
      const past = isInPast(b.date, b.endTime);
      if (when === "upcoming" && past) return false;
      if (when === "past" && !past) return false;
      if (!q) return true;
      return [b.roomName, b.building, b.purpose ?? "", b.bookedByName ?? "", b.bookedByEmail]
        .some((f) => f.toLowerCase().includes(q));
    });
    return when === "past" || when === "all" ? list.sort((a, b) => byTime(b, a)) : list.sort(byTime);
  }, [bookings, query, status, when]);

  const statusCount = (s: BookingStatus) => bookings.filter((b) => b.status === s).length;

  return (
    <div className="flex flex-col gap-6">
      <section className="uzh-card grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
        <div className="lg:col-span-12">
          <label htmlFor="booking-search" className="mb-2 block text-base font-semibold text-uzh-ink">
            Search by room, person or purpose
          </label>
          <div className="relative max-w-xl">
            <UiSearch className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-uzh-blue" />
            <input
              id="booking-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Aula, Anna Muster, workshop"
              className="h-12 w-full border border-input bg-white pl-11 pr-3 text-base text-uzh-ink outline-none placeholder:text-uzh-grey-3 focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue"
            />
          </div>
        </div>
        <div className="lg:col-span-5">
          <FilterPillGroup
            label="When"
            value={when}
            onChange={(v) => setWhen(v as typeof when)}
            options={[
              { value: "upcoming", label: "From today" },
              { value: "past", label: "In the past" },
              { value: "all", label: "Any time" },
            ]}
          />
        </div>
        <div className="lg:col-span-7">
          <FilterPillGroup
            label="Status"
            value={status}
            onChange={(v) => setStatus(v as typeof status)}
            options={[
              { value: "all", label: "All" },
              { value: "pending", label: `Waiting (${statusCount("pending")})` },
              { value: "confirmed", label: `Confirmed (${statusCount("confirmed")})` },
              { value: "rejected", label: `Declined (${statusCount("rejected")})` },
              { value: "cancelled", label: `Cancelled (${statusCount("cancelled")})` },
            ]}
          />
        </div>
      </section>

      <p className="text-lg text-uzh-ink" aria-live="polite">
        <strong>{rows.length}</strong> {rows.length === 1 ? "booking" : "bookings"} found
      </p>

      {rows.length === 0 ? (
        <p className="bg-uzh-tint px-6 py-10 text-center text-base text-uzh-body">
          No bookings match. Try “Any time” or “All” above, or a different search word.
        </p>
      ) : (
        <div className="overflow-x-auto border border-uzh-light-grey-3">
          <table className="w-full border-collapse text-base">
            <caption className="sr-only">Bookings</caption>
            <thead>
              <tr className="border-b border-uzh-light-grey-3 bg-uzh-tint text-left">
                <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Day</th>
                <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Time</th>
                <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Room</th>
                <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Booked by</th>
                <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Status</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-b border-uzh-light-grey-3 last:border-0 hover:bg-uzh-light-grey-1">
                  <td className="whitespace-nowrap px-4 py-3 text-uzh-ink">{format(parseISO(b.date), "EEE d MMM yyyy")}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-uzh-ink">
                    {b.startTime}–{b.endTime}
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-semibold text-uzh-ink">{b.roomName}</span>
                    {b.purpose && <span className="block text-sm text-uzh-body">{b.purpose}</span>}
                  </td>
                  <td className="px-4 py-3 text-uzh-ink">{b.bookedByName || b.bookedByEmail}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="outline" size="xs" onClick={() => onOpen(b)}>
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
