"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { signInWithPassword, signOut } from "@/actions/auth-actions";
import { Callout } from "@/components/explainer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UiSuccess } from "@/components/uzh-icons";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
import type { ViewerRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

interface DemoAccountsMenuProps {
  currentRole: ViewerRole;
  triggerLabel?: string;
  size?: "default" | "sm";
  className?: string;
}

/** One-click sign-in to every demo role — no email or password typing needed. */
export function DemoAccountsMenu({
  currentRole,
  triggerLabel = "Try a demo account",
  size = "default",
  className,
}: DemoAccountsMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [pendingRole, setPendingRole] = useState<ViewerRole | null>(null);

  const logInAs = async (email: string, password: string, role: ViewerRole, label: string) => {
    setPendingRole(role);
    const { error } = await signInWithPassword({ email, password });
    setPendingRole(null);
    if (error) {
      toast.error("Couldn't open that demo account", { description: error });
      return;
    }
    setOpen(false);
    // From the login/sign-up pages, continue to the start page; elsewhere stay put.
    if (pathname === "/login" || pathname === "/signup") router.push("/");
    router.refresh();
    toast.success(`You are now using the demo as: ${label}`);
  };

  const goExternal = async () => {
    setPendingRole("external");
    await signOut();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button type="button" variant="outline" size={size} className={className} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader className="pr-24">
          <DialogTitle>Try the demo in different roles</DialogTitle>
          <DialogDescription>
            Choose a role to see the app through that person&apos;s eyes. You&apos;ll be logged in
            immediately — no email or password needed. You can switch back at any time.
          </DialogDescription>
        </DialogHeader>

        <ul className="flex flex-col gap-3">
          {DEMO_ACCOUNTS.map((account) => {
            const isCurrent = account.role === currentRole;
            const isLoading = pendingRole === account.role;
            return (
              <li
                key={account.role}
                className={cn(
                  "flex flex-col gap-3 border-2 p-4 sm:flex-row sm:items-center",
                  isCurrent ? "border-uzh-blue bg-uzh-tint" : "border-uzh-light-grey-3 bg-white",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-uzh-ink">
                    {account.label}
                    {isCurrent && (
                      <span className="uzh-tag bg-uzh-blue text-white">
                        <UiSuccess className="size-3.5" />
                        You are here
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-base leading-relaxed text-uzh-body">{account.description}</p>
                </div>
                {!isCurrent && (
                  <Button
                    size="sm"
                    variant={account.role === "external" ? "ghost" : "default"}
                    className="shrink-0"
                    disabled={pendingRole !== null}
                    onClick={() =>
                      account.role === "external"
                        ? void goExternal()
                        : void logInAs(account.email!, account.password!, account.role, account.label)
                    }
                  >
                    {isLoading ? "One moment…" : account.role === "external" ? "Log out" : "Use this role"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>

        <Callout tone="demo">
          These shared demo accounts exist only in this demonstration. Nothing you do here affects
          real UZH rooms or bookings.
        </Callout>
      </DialogContent>
    </Dialog>
  );
}
