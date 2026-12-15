import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { PageShell } from "@/components/site/page-shell";

export default async function LoginPage() {
  // Already logged in? Nothing to do here.
  if (await getCurrentProfile(await createClient())) redirect("/");

  return (
    <PageShell profile={null}>
      <AuthCard
        title="Log in"
        subtitle="Once you're logged in, you can see which rooms are free and book them."
        footer={
          <>
            No account yet?{" "}
            <Link href="/signup" className="uzh-link">
              Create one here
            </Link>{" "}
            — it takes about a minute.
          </>
        }
      >
        <LoginForm />
      </AuthCard>
    </PageShell>
  );
}
