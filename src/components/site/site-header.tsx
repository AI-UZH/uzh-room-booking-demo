"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/actions/auth-actions";
import { DemoAccountsMenu } from "@/components/demo-accounts-menu";
import { openDemoGuide } from "@/components/demo-overlays";
import { DemoBanner } from "@/components/site/demo-banner";
import { Button } from "@/components/ui/button";
import { UiLogout } from "@/components/uzh-icons";
import type { AppProfile } from "@/lib/data/profile";
import { canApprove, canManageRooms, canManageUsers, roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";

export interface SiteHeaderProps {
  profile: AppProfile | null;
  /** Open booking requests — shown as a counter next to "Requests" for approvers. */
  pendingCount?: number;
}

interface NavItem {
  href: string;
  label: string;
  count?: number;
}

function navItems(profile: AppProfile | null, pendingCount?: number): NavItem[] {
  const items: NavItem[] = [{ href: "/", label: "Find a room" }];
  if (!profile) return items;
  items.push({ href: "/my-bookings", label: "My bookings" });
  if (canApprove(profile.role)) {
    items.push({ href: "/bookings", label: "Requests", count: pendingCount });
  }
  if (canManageRooms(profile.role)) items.push({ href: "/admin/rooms", label: "Rooms" });
  if (canManageUsers(profile.role)) items.push({ href: "/admin/users", label: "People" });
  return items;
}

export function SiteHeader({ profile, pendingCount }: SiteHeaderProps) {
  const pathname = usePathname();
  const items = navItems(profile, pendingCount);

  return (
    <header className="border-b border-uzh-light-grey-3 bg-white">
      <DemoBanner />
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 md:px-10 lg:flex-row lg:items-center lg:justify-between xl:px-[100px]">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-4"
            aria-label="Universität Zürich | UZH.ai — Room booking demo, go to start page"
          >
            <Image
              src="/images/uzhai-quer.svg"
              alt="Universität Zürich | UZH.ai"
              width={197}
              height={41}
              className="h-9 w-auto sm:h-10"
              priority
            />
            <span className="hidden border-l border-uzh-light-grey-5 pl-4 text-lg font-semibold leading-tight text-uzh-ink sm:block">
              Room booking
            </span>
          </Link>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
          <nav aria-label="Main" className="-mx-1 flex flex-wrap items-center gap-x-1 gap-y-1">
            {items.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 border-b-[3px] px-2 text-base font-semibold transition-colors",
                    active
                      ? "border-uzh-blue text-uzh-blue"
                      : "border-transparent text-uzh-ink hover:text-uzh-blue",
                  )}
                >
                  {item.label}
                  {!!item.count && (
                    <span
                      className="inline-flex min-w-6 items-center justify-center rounded-full bg-uzh-blue px-1.5 text-sm font-bold text-white"
                      aria-label={`${item.count} waiting for a decision`}
                    >
                      {item.count}
                    </span>
                  )}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={openDemoGuide}
              className="inline-flex min-h-11 items-center border-b-[3px] border-transparent px-2 text-base font-semibold text-uzh-ink transition-colors hover:text-uzh-blue"
            >
              Help
            </button>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {profile ? (
              <>
                <div className="mr-1 text-sm leading-tight">
                  <p className="font-semibold text-uzh-ink">{profile.fullName || profile.email}</p>
                  <p className="text-uzh-body">Signed in as {roleLabels[profile.role]}</p>
                </div>
                <DemoAccountsMenu currentRole={profile.role} triggerLabel="Switch role" size="sm" />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    void signOut();
                  }}
                >
                  <UiLogout className="size-4" />
                  Log out
                </Button>
              </>
            ) : (
              <>
                <DemoAccountsMenu currentRole="external" size="sm" />
                <Button asChild size="sm">
                  <Link href="/login">Log in</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
