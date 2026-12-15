import type { ReactNode } from "react";
import { Callout } from "@/components/explainer";
import { DemoAccountsMenu } from "@/components/demo-accounts-menu";
import { Container } from "@/components/site/page-shell";

/** Shared layout for the log-in and sign-up pages: the form, with the one-click demo option beside it. */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="bg-uzh-tint">
      <Container className="grid grid-cols-1 gap-8 py-10 lg:grid-cols-12 lg:py-14">
        <section className="uzh-card p-6 sm:p-8 lg:col-span-7">
          <h1 className="text-3xl">{title}</h1>
          <p className="mt-2 text-lg text-uzh-body">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-6 border-t border-uzh-light-grey-3 pt-5 text-base text-uzh-body">{footer}</p>
        </section>

        <aside className="flex flex-col gap-4 lg:col-span-5">
          <div className="uzh-card p-6 sm:p-8">
            <h2 className="text-2xl">The quickest way: a demo account</h2>
            <p className="mt-2 text-base text-uzh-body">
              Want to look around first? Choose a ready-made demo account. You are logged in with one
              click — no email, no password to remember.
            </p>
            <DemoAccountsMenu currentRole="external" className="mt-4" />
          </div>
          <Callout tone="demo" title="Remember: this is a demo">
            Accounts and bookings only exist in this demonstration. Use any email address you like —
            nothing is connected to the real UZH systems.
          </Callout>
        </aside>
      </Container>
    </div>
  );
}
