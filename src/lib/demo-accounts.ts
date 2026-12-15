import type { ViewerRole } from "@/lib/roles";

export interface DemoAccount {
  role: ViewerRole;
  label: string;
  email: string | null;
  password: string | null;
  description: string;
}

/**
 * Every role this showcase demonstrates, "external" (signed out) included.
 * The four real accounts share one password on purpose — this is a public
 * demo, the point is letting anyone click through every permission tier in
 * seconds, not protecting anything. See [Header]'s "Demo access" menu.
 */
export const DEMO_PASSWORD = "DemoPassword123!";

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "external",
    label: "Guest (not logged in)",
    email: null,
    password: null,
    description:
      "See every room, its photos and accessibility — but no free times. Guests can send a question to the room team instead of booking.",
  },
  {
    role: "member",
    label: "Member — staff or student",
    email: "demo.member@uzh.ch",
    password: DEMO_PASSWORD,
    description:
      "Sees free times and books rooms. Most rooms are confirmed at once; large halls wait for approval. Can change or cancel their own bookings.",
  },
  {
    role: "approver",
    label: "Room manager (approver)",
    email: "demo.approver@uzh.ch",
    password: DEMO_PASSWORD,
    description:
      "Everything a member can do, plus the Requests page: approve or decline requests, cancel bookings and answer guests' questions.",
  },
  {
    role: "admin",
    label: "Administrator",
    email: "demo.admin@uzh.ch",
    password: DEMO_PASSWORD,
    description:
      "Everything a room manager can do, plus moving anyone's booking to another time and adding, editing or switching off rooms.",
  },
  {
    role: "super_admin",
    label: "Super administrator",
    email: "demo.super@uzh.ch",
    password: DEMO_PASSWORD,
    description:
      "Full access: everything above, plus deciding who is a room manager or administrator, and deleting rooms for good.",
  },
];
