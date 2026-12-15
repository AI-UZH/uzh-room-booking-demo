import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAllBookings } from "@/lib/data/bookings";
import { getEnquiries } from "@/lib/data/enquiries";
import { getShellData } from "@/lib/data/shell";
import { canApprove, roleLabels } from "@/lib/roles";
import { ManagerDashboard } from "@/components/manager/manager-dashboard";
import { Container, PageIntro, PageShell } from "@/components/site/page-shell";

export default async function BookingsPage() {
  const supabase = await createClient();
  const shell = await getShellData(supabase);
  const { profile } = shell;
  if (!profile) redirect("/login");
  if (!canApprove(profile.role)) redirect("/");

  const [bookings, enquiries] = await Promise.all([getAllBookings(supabase), getEnquiries(supabase)]);

  return (
    <PageShell {...shell}>
      <PageIntro kicker={`For room managers · signed in as ${roleLabels[profile.role]}`} title="Requests and bookings">
        Decide on booking requests, keep an eye on what&apos;s coming up, and answer questions from
        guests. Start with <strong className="text-uzh-ink">Waiting for you</strong> — that&apos;s
        everything that needs a decision.
      </PageIntro>
      <Container className="py-10">
        <ManagerDashboard
          initialBookings={bookings}
          initialEnquiries={enquiries}
          viewerRole={profile.role}
          viewerName={profile.fullName || profile.email}
        />
      </Container>
    </PageShell>
  );
}
