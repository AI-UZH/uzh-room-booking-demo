import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getBuildings, getRoomTypeIdBySlug, getRoomTypes, getRooms } from "@/lib/data/rooms";
import { getShellData } from "@/lib/data/shell";
import { canManageRooms } from "@/lib/roles";
import { AdminRoomsPanel } from "@/components/admin/admin-rooms-panel";
import { Container, PageIntro, PageShell } from "@/components/site/page-shell";

export default async function AdminRoomsPage() {
  const supabase = await createClient();
  const shell = await getShellData(supabase);
  const { profile } = shell;
  if (!profile) redirect("/login");
  if (!canManageRooms(profile.role)) redirect("/");

  const [rooms, roomTypes, buildings, roomTypeIdBySlug] = await Promise.all([
    getRooms(supabase, { includeInactive: true }),
    getRoomTypes(supabase),
    getBuildings(supabase),
    getRoomTypeIdBySlug(supabase),
  ]);

  return (
    <PageShell {...shell}>
      <PageIntro kicker="For administrators" title="Rooms">
        Add new rooms, update their details, or switch a room off so it can&apos;t be booked for a
        while. Switching off keeps the room&apos;s history; deleting removes it for good.
      </PageIntro>
      <Container className="py-10">
        <AdminRoomsPanel
          initialRooms={rooms}
          buildings={buildings}
          roomTypes={roomTypes}
          roomTypeIdBySlug={roomTypeIdBySlug}
          viewerRole={profile.role}
        />
      </Container>
    </PageShell>
  );
}
