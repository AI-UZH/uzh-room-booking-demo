"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { setUserRoleAction } from "@/actions/admin-actions";
import { Callout } from "@/components/explainer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UiSearch } from "@/components/uzh-icons";
import type { MemberOption } from "@/lib/data/profile";
import { roleLabels } from "@/lib/roles";
import type { UserRole } from "@/lib/supabase/types";

const ROLES: { role: UserRole; explain: string }[] = [
  { role: "member", explain: "Books rooms for themselves." },
  { role: "approver", explain: "Also approves and declines requests." },
  { role: "admin", explain: "Also manages rooms and moves bookings." },
  { role: "super_admin", explain: "Also decides everyone's role." },
];

export function AdminUsersPanel({ initialMembers, currentUserId }: { initialMembers: MemberOption[]; currentUserId: string }) {
  const router = useRouter();
  const [members, setMembers] = useState(initialMembers);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => !q || [m.fullName ?? "", m.email].some((f) => f.toLowerCase().includes(q)));
  }, [members, query]);

  const changeRole = async (member: MemberOption, role: UserRole) => {
    setBusyId(member.id);
    const { error } = await setUserRoleAction(member.id, role);
    setBusyId(null);
    if (error) {
      toast.error("Couldn't change this role", { description: error });
      return;
    }
    setMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, role } : m)));
    toast.success(`${member.fullName || member.email} is now: ${roleLabels[role]}`);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <Callout title="What the roles can do">
        <ul className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
          {ROLES.map((r) => (
            <li key={r.role}>
              <strong>{roleLabels[r.role]}:</strong> {r.explain}
            </li>
          ))}
        </ul>
      </Callout>

      <div className="max-w-xl">
        <label htmlFor="people-search" className="mb-2 block text-base font-semibold text-uzh-ink">
          Search people
        </label>
        <div className="relative">
          <UiSearch className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-uzh-blue" />
          <input
            id="people-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name or email"
            className="h-12 w-full border border-input bg-white pl-11 pr-3 text-base text-uzh-ink outline-none focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue"
          />
        </div>
      </div>

      <div className="overflow-x-auto border border-uzh-light-grey-3">
        <table className="w-full border-collapse text-base">
          <caption className="sr-only">People and their roles</caption>
          <thead>
            <tr className="border-b border-uzh-light-grey-3 bg-uzh-tint text-left">
              <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Name</th>
              <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Email</th>
              <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Role</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((m) => (
              <tr key={m.id} className="border-b border-uzh-light-grey-3 last:border-0">
                <td className="px-4 py-3 font-semibold text-uzh-ink">
                  {m.fullName || "–"}
                  {m.id === currentUserId && <span className="ml-2 font-normal text-uzh-body">(you)</span>}
                </td>
                <td className="px-4 py-3 text-uzh-ink">{m.email}</td>
                <td className="px-4 py-3">
                  <Select
                    value={m.role}
                    onValueChange={(v) => void changeRole(m, v as UserRole)}
                    disabled={busyId === m.id || m.id === currentUserId}
                  >
                    <SelectTrigger className="w-52" aria-label={`Role of ${m.fullName || m.email}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r.role} value={r.role}>
                          {roleLabels[r.role]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
