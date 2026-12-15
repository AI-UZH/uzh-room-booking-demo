import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader, type SiteHeaderProps } from "@/components/site/site-header";
import { cn } from "@/lib/utils";

/** Header + footer frame shared by every page, so navigation never moves. */
export function PageShell({
  children,
  ...header
}: SiteHeaderProps & { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader {...header} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

/** Max-width container using the style guide's page padding (16 / 40 / 100 px). */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[1440px] px-4 md:px-10 xl:px-[100px]", className)}>
      {children}
    </div>
  );
}

/** Page title block: kicker, h1, plain-language lead. */
export function PageIntro({
  kicker,
  title,
  children,
  aside,
}: {
  kicker?: string;
  title: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="border-b border-uzh-light-grey-3 bg-uzh-tint">
      <Container className="flex flex-col gap-6 py-10 lg:flex-row lg:items-end lg:justify-between lg:py-12">
        <div className="max-w-3xl">
          {kicker && <p className="uzh-kicker mb-2">{kicker}</p>}
          <h1 className="text-3xl sm:text-[2.625rem]">{title}</h1>
          {children && (
            <div className="mt-4 text-lg leading-relaxed text-uzh-body">{children}</div>
          )}
        </div>
        {aside}
      </Container>
    </section>
  );
}
