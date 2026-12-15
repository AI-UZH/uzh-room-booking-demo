import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listMembers } from "@/lib/data/profile";
import { getShellData } from "@/lib/data/shell";
import { canManageUsers } from "@/lib/roles";
import { AdminUsersPanel } from "@/components/admin/admin-users-panel";
import { Container, PageIntro, PageShell } from "@/components/site/page-shell";

export default async function AdminUsersPage() {
  const supabase = await createClient();
  const shell = await getShellData(supabase);
  const { profile } = shell;
  if (!profile) redirect("/login");
  if (!canManageUsers(profile.role)) redirect("/");

  const members = await listMembers(supabase);

  return (
    <PageShell {...shell}>
      <PageIntro kicker="For super administrators" title="People and roles">
        Decide who can approve requests and who can manage rooms. Changes apply the next time the
        person opens a page. You can&apos;t change your own role — ask another super administrator.
      </PageIntro>
      <Container className="py-10">
        <AdminUsersPanel initialMembers={members} currentUserId={profile.id} />
      </Container>
    </PageShell>
  );
}
