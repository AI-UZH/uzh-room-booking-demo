"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Room } from "@/lib/rooms";

export type RoomSort = "name" | "capacity-asc" | "capacity-desc";

const OPTIONS: { value: RoomSort; label: string }[] = [
  { value: "name", label: "Name (A to Z)" },
  { value: "capacity-asc", label: "Smallest rooms first" },
  { value: "capacity-desc", label: "Largest rooms first" },
];

export function sortRooms(rooms: Room[], sort: RoomSort): Room[] {
  if (sort === "name") return [...rooms].sort((a, b) => a.name.localeCompare(b.name));
  const dir = sort === "capacity-asc" ? 1 : -1;
  return [...rooms].sort((a, b) => dir * (a.capacity - b.capacity) || a.name.localeCompare(b.name));
}

export function RoomSortSelect({
  value,
  onChange,
  id = "room-sort",
}: {
  value: RoomSort;
  onChange: (v: RoomSort) => void;
  id?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-base font-semibold text-uzh-ink">
        Sort by
      </label>
      <Select value={value} onValueChange={(v) => onChange(v as RoomSort)}>
        <SelectTrigger id={id} className="w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
