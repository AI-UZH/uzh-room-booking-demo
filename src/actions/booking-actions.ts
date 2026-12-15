"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { BookingStatus, Json } from "@/lib/supabase/types";
import type { EventRequestDetails } from "@/lib/event-request";
import { friendlyError, validateBooking } from "@/lib/booking-rules";

type Result = { error: string | null; status?: BookingStatus };

interface ScheduleInput {
  date: string;
  startTime: string;
  endTime: string;
  attendees?: number | null;
  purpose?: string | null;
}

function refreshEverywhere() {
  // Every page shows bookings in some form (availability, my bookings,
  // the requests dashboard and the header's counter).
  revalidatePath("/", "layout");
}

async function roomCapacity(
  supabase: Awaited<ReturnType<typeof createClient>>,
  roomId: string,
): Promise<number | undefined> {
  const { data } = await supabase.from("rooms").select("capacity").eq("id", roomId).maybeSingle();
  return data?.capacity;
}

async function bookingRoomCapacity(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bookingId: string,
): Promise<number | undefined> {
  const { data } = await supabase
    .from("bookings")
    .select("rooms ( capacity )")
    .eq("id", bookingId)
    .maybeSingle();
  return (data?.rooms as { capacity: number } | null)?.capacity;
}

/**
 * Creates a booking. Whether it is confirmed straight away or waits for a
 * room manager is decided by the database from the room's settings — the
 * client can't ask to skip approval.
 */
export async function createBookingAction(
  input: ScheduleInput & { roomId: string; eventRequest?: EventRequestDetails | null },
): Promise<Result> {
  const supabase = await createClient();
  const invalid = validateBooking({
    ...input,
    capacity: await roomCapacity(supabase, input.roomId),
  });
  if (invalid) return { error: invalid };

  const { data, error } = await supabase.rpc("create_booking", {
    p_room_id: input.roomId,
    p_date: input.date,
    p_start_time: input.startTime,
    p_end_time: input.endTime,
    p_attendees: input.attendees ?? undefined,
    p_purpose: input.purpose?.trim() || undefined,
    p_instant: false,
    p_event_request: (input.eventRequest as unknown as Json) ?? undefined,
  });
  if (error) return { error: friendlyError(error.message) };
  refreshEverywhere();
  return { error: null, status: data?.status };
}

/**
 * Cancels a booking. Members can only cancel their own (RLS); room managers
 * can cancel any and leave a short note that goes into the email.
 */
export async function cancelBookingAction(
  bookingId: string,
  note?: string | null,
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const update: { status: "cancelled"; decision_note?: string } = { status: "cancelled" };
  if (note?.trim()) update.decision_note = note.trim().slice(0, 1000);
  const { data, error } = await supabase
    .from("bookings")
    .update(update)
    .eq("id", bookingId)
    .in("status", ["pending", "confirmed"])
    .select("id");
  if (error) return { error: friendlyError(error.message) };
  if (!data || data.length === 0) {
    return { error: "This booking can't be cancelled any more — it may already be cancelled or declined." };
  }
  refreshEverywhere();
  return { error: null };
}

/** Room manager decision on a waiting request, with an optional message for the person. */
export async function decideBookingAction(input: {
  bookingId: string;
  status: "confirmed" | "rejected";
  note?: string;
}): Promise<{ error: string | null }> {
  const supabase = await createClient();

  // Only waiting requests can be decided — re-approving a cancelled
  // booking would silently resurrect it (and could clash with a newer one).
  const { data: current } = await supabase
    .from("bookings")
    .select("status")
    .eq("id", input.bookingId)
    .maybeSingle();
  if (current && current.status !== "pending") {
    return { error: "Someone already dealt with this request. The page will refresh to show the latest state." };
  }

  const { error } = await supabase.rpc("decide_booking", {
    p_booking_id: input.bookingId,
    p_status: input.status,
    p_note: input.note?.trim() || undefined,
  });
  if (error) return { error: friendlyError(error.message) };
  refreshEverywhere();
  return { error: null };
}

/**
 * The booker editing their own pending/confirmed booking. If the room
 * requires approval, this sends it back to pending — see
 * update_own_booking() for why.
 */
export async function updateOwnBookingAction(
  input: ScheduleInput & { bookingId: string },
): Promise<Result> {
  const supabase = await createClient();
  const invalid = validateBooking({
    ...input,
    capacity: await bookingRoomCapacity(supabase, input.bookingId),
  });
  if (invalid) return { error: invalid };

  const { data, error } = await supabase.rpc("update_own_booking", {
    p_booking_id: input.bookingId,
    p_date: input.date,
    p_start_time: input.startTime,
    p_end_time: input.endTime,
    p_attendees: input.attendees ?? undefined,
    p_purpose: input.purpose?.trim() || undefined,
  });
  if (error) return { error: friendlyError(error.message) };
  refreshEverywhere();
  return { error: null, status: data?.status };
}

/** Admin+ only — reschedules someone else's booking (date/time/attendees/purpose). */
export async function adminUpdateBookingAction(
  input: ScheduleInput & { bookingId: string },
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const invalid = validateBooking({
    ...input,
    capacity: await bookingRoomCapacity(supabase, input.bookingId),
    allowPast: true,
  });
  if (invalid) return { error: invalid };

  const { error } = await supabase.rpc("admin_update_booking", {
    p_booking_id: input.bookingId,
    p_date: input.date,
    p_start_time: input.startTime,
    p_end_time: input.endTime,
    p_attendees: input.attendees ?? undefined,
    p_purpose: input.purpose?.trim() || undefined,
  });
  if (error) return { error: friendlyError(error.message) };
  refreshEverywhere();
  return { error: null };
}
