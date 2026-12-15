"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, isValidEmail } from "@/lib/booking-rules";
import type { EnquiryStatus } from "@/lib/data/enquiries";

/** Open to anyone, including anonymous external visitors — no RLS auth check. */
export async function submitEnquiryAction(input: {
  roomId?: string | null;
  name: string;
  email: string;
  message: string;
}): Promise<{ error: string | null }> {
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();
  if (!name) return { error: "Please tell us your name." };
  if (!isValidEmail(email)) return { error: "Please check your email address — it doesn't look complete." };
  if (message.length < 5) return { error: "Please write a short message so we know what you need." };
  if (message.length > 3000 || name.length > 120) {
    return { error: "That's a bit long — please shorten your message." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("enquiries").insert({
    room_id: input.roomId ?? null,
    name,
    email,
    message,
  });
  if (error) return { error: friendlyError(error.message) };
  revalidatePath("/bookings");
  return { error: null };
}

/** Approver+ only (RLS) — move a visitor's message along: new → responded → closed. */
export async function setEnquiryStatusAction(
  id: string,
  status: EnquiryStatus,
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { error } = await supabase.from("enquiries").update({ status }).eq("id", id);
  if (error) return { error: friendlyError(error.message) };
  revalidatePath("/bookings");
  return { error: null };
}
