import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";
import { PageShell } from "@/components/site/page-shell";

export default async function SignupPage() {
  // Already logged in? Nothing to do here.
  if (await getCurrentProfile(await createClient())) redirect("/");

  return (
    <PageShell profile={null}>
      <AuthCard
        title="Create your account"
        subtitle="With an account you can book rooms and keep track of your bookings."
        footer={
          <>
            Already have an account?{" "}
            <Link href="/login" className="uzh-link">
              Log in here
            </Link>
            .
          </>
        }
      >
        <SignupForm />
      </AuthCard>
    </PageShell>
  );
}
