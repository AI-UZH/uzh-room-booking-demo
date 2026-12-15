import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMyBookings } from "@/lib/data/bookings";
import { getShellData } from "@/lib/data/shell";
import { MyBookingsView } from "@/components/my-bookings-view";
import { Callout } from "@/components/explainer";
import { Container, PageIntro, PageShell } from "@/components/site/page-shell";

export default async function MyBookingsPage() {
  const supabase = await createClient();
  const shell = await getShellData(supabase);
  if (!shell.profile) redirect("/login");

  const bookings = await getMyBookings(supabase);

  return (
    <PageShell {...shell}>
      <PageIntro kicker="Your account" title="My bookings">
        Everything you have booked, with the next booking first. You can change the day and time, or
        cancel, as long as the booking hasn&apos;t taken place yet.
      </PageIntro>
      <Container className="flex flex-col gap-8 py-10">
        <Callout tone="demo" title="These are demo bookings">
          They exist only in this demonstration — no room has really been reserved for you.
        </Callout>
        <MyBookingsView initialBookings={bookings} />
      </Container>
    </PageShell>
  );
}
