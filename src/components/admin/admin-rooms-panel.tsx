"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteRoomAction, setRoomActiveAction } from "@/actions/room-actions";
import { RoomForm } from "@/components/admin/room-form";
import { FilterPillGroup } from "@/components/filter-pill-group";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UiSearch } from "@/components/uzh-icons";
import type { BuildingOption } from "@/lib/data/rooms";
import type { Room, RoomType } from "@/lib/rooms";
import type { UserRole } from "@/lib/supabase/types";

interface AdminRoomsPanelProps {
  initialRooms: Room[];
  buildings: BuildingOption[];
  roomTypes: RoomType[];
  roomTypeIdBySlug: Record<string, string>;
  viewerRole: UserRole;
}

export function AdminRoomsPanel({ initialRooms, buildings, roomTypes, roomTypeIdBySlug, viewerRole }: AdminRoomsPanelProps) {
  const router = useRouter();
  const [rooms, setRooms] = useState(initialRooms);
  const [seen, setSeen] = useState(initialRooms);
  if (seen !== initialRooms) {
    setSeen(initialRooms);
    setRooms(initialRooms);
  }
  const [editing, setEditing] = useState<Room | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Room | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<"all" | "active" | "inactive">("all");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms.filter((r) => {
      if (show === "active" && !r.isActive) return false;
      if (show === "inactive" && r.isActive) return false;
      return !q || [r.name, r.code, r.building, r.address].some((f) => f.toLowerCase().includes(q));
    });
  }, [rooms, query, show]);

  const handleSaved = () => {
    setEditing(null);
    setCreating(false);
    router.refresh();
  };

  const toggleActive = async (room: Room) => {
    setBusyId(room.id);
    const { error } = await setRoomActiveAction(room.id, !room.isActive);
    setBusyId(null);
    if (error) {
      toast.error("Couldn't update this room", { description: error });
      return;
    }
    setRooms((prev) => prev.map((r) => (r.id === room.id ? { ...r, isActive: !room.isActive } : r)));
    toast.success(room.isActive ? "Room switched off — it can no longer be booked" : "Room switched on again");
    router.refresh();
  };

  const remove = async (room: Room) => {
    setBusyId(room.id);
    const { error } = await deleteRoomAction(room.id);
    setBusyId(null);
    setDeleting(null);
    if (error) {
      toast.error("Couldn't delete this room", {
        description: error.includes("foreign key")
          ? "This room still has bookings. Switch it off instead — that keeps its history."
          : error,
      });
      return;
    }
    setRooms((prev) => prev.filter((r) => r.id !== room.id));
    toast.success("Room deleted");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="uzh-card grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-5">
          <label htmlFor="room-admin-search" className="mb-2 block text-base font-semibold text-uzh-ink">
            Search rooms
          </label>
          <div className="relative">
            <UiSearch className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-uzh-blue" />
            <input
              id="room-admin-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, code or building"
              className="h-12 w-full border border-input bg-white pl-11 pr-3 text-base text-uzh-ink outline-none focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue"
            />
          </div>
        </div>
        <div className="lg:col-span-5">
          <FilterPillGroup
            label="Show"
            value={show}
            onChange={(v) => setShow(v as typeof show)}
            options={[
              { value: "all", label: `All (${rooms.length})` },
              { value: "active", label: "Bookable" },
              { value: "inactive", label: "Switched off" },
            ]}
          />
        </div>
        <div className="lg:col-span-2 lg:text-right">
          <Button onClick={() => setCreating(true)}>Add a room</Button>
        </div>
      </section>

      <p className="text-lg text-uzh-ink" aria-live="polite">
        <strong>{shown.length}</strong> rooms
      </p>

      <div className="overflow-x-auto border border-uzh-light-grey-3">
        <table className="w-full border-collapse text-base">
          <caption className="sr-only">Rooms</caption>
          <thead>
            <tr className="border-b border-uzh-light-grey-3 bg-uzh-tint text-left">
              <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Room</th>
              <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Type</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold text-uzh-ink">Seats</th>
              <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Booking</th>
              <th scope="col" className="px-4 py-3 font-semibold text-uzh-ink">Status</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((room) => (
              <tr key={room.id} className="border-b border-uzh-light-grey-3 last:border-0">
                <td className="px-4 py-3">
                  <span className="block font-semibold text-uzh-ink">{room.name}</span>
                  <span className="block text-sm text-uzh-body">{room.address} · {room.building}</span>
                </td>
                <td className="px-4 py-3 text-uzh-ink">{room.roomType?.name ?? "–"}</td>
                <td className="px-4 py-3 text-right text-uzh-ink">{room.capacity}</td>
                <td className="px-4 py-3">
                  <span className={room.requiresApproval ? "uzh-tag bg-uzh-gold-1 text-uzh-ink" : "uzh-tag bg-uzh-tint text-uzh-blue"}>
                    {room.requiresApproval ? "Needs approval" : "Confirmed at once"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={room.isActive ? "uzh-tag bg-uzh-apple-1 text-uzh-apple-5" : "uzh-tag bg-uzh-light-grey-2 text-uzh-body"}>
                    {room.isActive ? "Bookable" : "Switched off"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button size="xs" variant="outline" onClick={() => setEditing(room)}>
                      Edit
                    </Button>
                    <Button size="xs" variant="ghost" disabled={busyId === room.id} onClick={() => void toggleActive(room)}>
                      {room.isActive ? "Switch off" : "Switch on"}
                    </Button>
                    {viewerRole === "super_admin" && (
                      <Button size="xs" variant="destructive" disabled={busyId === room.id} onClick={() => setDeleting(room)}>
                        Delete
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={!!editing || creating} onOpenChange={(open) => !open && (setEditing(null), setCreating(false))}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader className="pr-24">
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Add a room"}</DialogTitle>
            <DialogDescription>
              Changes are visible to everyone straight away. Rooms that need approval send each
              booking to a room manager first.
            </DialogDescription>
          </DialogHeader>
          <RoomForm
            key={editing?.id ?? "new"}
            buildings={buildings}
            roomTypes={roomTypes}
            roomTypeIdBySlug={roomTypeIdBySlug}
            existing={editing ?? undefined}
            onSaved={handleSaved}
            onCancel={() => {
              setEditing(null);
              setCreating(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent className="sm:max-w-lg">
          {deleting && (
            <>
              <DialogHeader className="pr-24">
                <DialogTitle>Delete {deleting.name} for good?</DialogTitle>
                <DialogDescription>
                  This cannot be undone. If the room might come back, choose “Switch off” instead — it
                  hides the room but keeps its bookings.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDeleting(null)}>
                  Keep the room
                </Button>
                <Button variant="destructive-solid" disabled={busyId === deleting.id} onClick={() => void remove(deleting)}>
                  Delete for good
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
