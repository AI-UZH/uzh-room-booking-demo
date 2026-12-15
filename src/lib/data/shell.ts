import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { countPendingBookings } from "@/lib/data/bookings";
import { getCurrentProfile, type AppProfile } from "@/lib/data/profile";
import { canApprove } from "@/lib/roles";

/** What the page header needs on every page: who's signed in, and (for room managers) how many requests wait. */
export async function getShellData(
  supabase: SupabaseClient<Database>,
): Promise<{ profile: AppProfile | null; pendingCount: number }> {
  const profile = await getCurrentProfile(supabase);
  const pendingCount = profile && canApprove(profile.role) ? await countPendingBookings(supabase) : 0;
  return { profile, pendingCount };
}
