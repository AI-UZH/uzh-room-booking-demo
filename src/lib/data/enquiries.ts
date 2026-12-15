import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export type EnquiryStatus = Database["public"]["Enums"]["enquiry_status"];

/** A "Contact us" message from a visitor without an account. */
export interface AppEnquiry {
  id: string;
  roomId: string | null;
  roomName: string | null;
  name: string;
  email: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
}

/** Approver+ only (RLS): every enquiry, newest first. */
export async function getEnquiries(supabase: SupabaseClient<Database>): Promise<AppEnquiry[]> {
  const { data, error } = await supabase
    .from("enquiries")
    .select("id, room_id, name, email, message, status, created_at, rooms ( name )")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    roomId: row.room_id,
    roomName: (row.rooms as { name: string } | null)?.name ?? null,
    name: row.name,
    email: row.email,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  }));
}
