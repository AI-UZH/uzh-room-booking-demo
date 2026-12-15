import { createClient } from "@/lib/supabase/server";
import { getRooms, getRoomTypes } from "@/lib/data/rooms";
import { getShellData } from "@/lib/data/shell";
import { RoomsApp } from "@/components/rooms-app";
import { PageShell } from "@/components/site/page-shell";

export default async function Home() {
  const supabase = await createClient();
  const [rooms, roomTypes, shell] = await Promise.all([
    getRooms(supabase),
    getRoomTypes(supabase),
    getShellData(supabase),
  ]);

  return (
    <PageShell {...shell}>
      <RoomsApp initialRooms={rooms} roomTypes={roomTypes} profile={shell.profile} />
    </PageShell>
  );
}
