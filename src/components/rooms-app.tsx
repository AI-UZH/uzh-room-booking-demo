"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { addDays, startOfDay } from "date-fns";
import { CalendarView } from "@/components/calendar-view";
import { ANY_CAPACITY, isCapacityRangeActive, matchesCapacityRange, type CapacityRange } from "@/components/capacity-range-filter";
import { Callout } from "@/components/explainer";
import { FiltersPanel, ResultsBar, type RoomView } from "@/components/filters-panel";
import { HomeHero } from "@/components/home-hero";
import { RoomCard } from "@/components/room-card";
import { RoomDetailDialog } from "@/components/room-detail-dialog";
import { RoomListItem } from "@/components/room-list-item";
import { RoomSortSelect, sortRooms, type RoomSort } from "@/components/room-sort";
import { Container } from "@/components/site/page-shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TopicLocation } from "@/components/uzh-icons";
import {
  DEFAULT_ACCESSIBILITY_FILTER,
  isAccessibilityFilterActive,
  matchesAccessibilityFilter,
  type AccessibilityFilter,
} from "@/lib/accessibility-filter";
import type { BusySlot } from "@/lib/data/booking-types";
import { getBusySlots } from "@/lib/data/bookings";
import type { AppProfile } from "@/lib/data/profile";
import type { Building, Room, RoomType } from "@/lib/rooms";
import { dateKey, getRoomAvailability } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/client";

interface RoomsAppProps {
  initialRooms: Room[];
  roomTypes: RoomType[];
  profile: AppProfile | null;
}

/** How far ahead availability is loaded (and so how far ahead "Free" is shown). */
const AVAILABILITY_DAYS = 90;

function roomMatchesSearch(room: Room, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [room.name, room.building, room.address, room.code, room.shortCode, room.roomType?.name ?? "", ...room.features]
    .some((field) => field.toLowerCase().includes(q));
}

export function RoomsApp({ initialRooms, roomTypes, profile }: RoomsAppProps) {
  const router = useRouter();
  const isExternal = !profile;

  const [capacityRange, setCapacityRange] = useState<CapacityRange>(ANY_CAPACITY);
  const [sort, setSort] = useState<RoomSort>("name");
  const [building, setBuilding] = useState<Building | "all">("all");
  const [roomTypeSlug, setRoomTypeSlug] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [browseDate, setBrowseDate] = useState<Date>(() => startOfDay(new Date()));
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [accessibility, setAccessibility] = useState<AccessibilityFilter>(DEFAULT_ACCESSIBILITY_FILTER);
  const [roomView, setRoomView] = useState<RoomView>("grid");
  const [view, setView] = useState<"grid" | "calendar">("grid");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [prefill, setPrefill] = useState<{ date?: Date; start?: string }>({});
  const [busySlots, setBusySlots] = useState<BusySlot[]>([]);

  const rooms = useMemo(() => sortRooms(initialRooms, sort), [initialRooms, sort]);
  const browseDateKey = dateKey(browseDate);

  // Members and above can see occupancy (never identity) across a rolling
  // window — visitors who aren't logged in have no grant on
  // get_busy_slots() at all, so we don't even try.
  const refreshAvailability = useCallback(async () => {
    if (isExternal || initialRooms.length === 0) return;
    try {
      const slots = await getBusySlots(
        createClient(),
        initialRooms.map((r) => r.id),
        dateKey(new Date()),
        dateKey(addDays(new Date(), AVAILABILITY_DAYS)),
      );
      setBusySlots(slots);
    } catch (err) {
      console.error("Failed to load availability", err);
    }
  }, [isExternal, initialRooms]);

  useEffect(() => {
    // Fetch-on-mount: the setState happens after the network round trip.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshAvailability();
  }, [refreshAvailability]);

  const filteredRooms = useMemo(
    () =>
      rooms.filter((room) => {
        if (!matchesCapacityRange(room.capacity, capacityRange)) return false;
        if (building !== "all" && room.building !== building) return false;
        if (roomTypeSlug !== "all" && room.roomType?.slug !== roomTypeSlug) return false;
        if (!matchesAccessibilityFilter(room, accessibility)) return false;
        if (!isExternal && onlyAvailable && !getRoomAvailability(busySlots, room.id, browseDateKey).hasAvailability) {
          return false;
        }
        return roomMatchesSearch(room, search);
      }),
    [rooms, capacityRange, building, roomTypeSlug, accessibility, search, onlyAvailable, browseDateKey, isExternal, busySlots],
  );

  const filtersActive =
    isCapacityRangeActive(capacityRange) ||
    building !== "all" ||
    roomTypeSlug !== "all" ||
    search.trim() !== "" ||
    onlyAvailable ||
    isAccessibilityFilterActive(accessibility);

  const resetFilters = () => {
    setCapacityRange(ANY_CAPACITY);
    setBuilding("all");
    setRoomTypeSlug("all");
    setSearch("");
    setOnlyAvailable(false);
    setAccessibility(DEFAULT_ACCESSIBILITY_FILTER);
  };

  const openRoom = (room: Room, date?: Date, start?: string) => {
    setSelectedRoom(room);
    setPrefill(isExternal ? {} : { date: date ?? browseDate, start });
    setDialogOpen(true);
  };

  return (
    <>
      <HomeHero signedIn={!isExternal} />

      <Container className="py-10">
        <Tabs value={view} onValueChange={(v) => setView(v as typeof view)} className="gap-8">
          {!isExternal && (
            <div className="flex flex-col gap-3">
              <p className="text-base text-uzh-body">Choose how you&apos;d like to search:</p>
              <TabsList aria-label="How to search">
                <TabsTrigger value="grid">Browse rooms</TabsTrigger>
                <TabsTrigger value="calendar">Timetable of free hours</TabsTrigger>
              </TabsList>
            </div>
          )}

          <TabsContent value="grid" className="mt-0 flex flex-col gap-8">
            {isExternal && (
              <Callout
                title="You are browsing as a guest"
                action={
                  <Button variant="outline" size="sm" onClick={() => router.push("/login")}>
                    Log in to book
                  </Button>
                }
              >
                You can look at every room, its photos and its accessibility. Free times and
                booking are only shown once you are logged in — just like at the real university.
              </Callout>
            )}

            <FiltersPanel
              capacityRange={capacityRange}
              onCapacityRangeChange={setCapacityRange}
              building={building}
              onBuildingChange={setBuilding}
              roomTypes={roomTypes}
              roomTypeSlug={roomTypeSlug}
              onRoomTypeChange={setRoomTypeSlug}
              search={search}
              onSearchChange={setSearch}
              date={browseDate}
              onDateChange={setBrowseDate}
              onlyAvailable={onlyAvailable}
              onOnlyAvailableChange={setOnlyAvailable}
              accessibility={accessibility}
              onAccessibilityChange={setAccessibility}
              showAvailability={!isExternal}
            />

            <div className="flex flex-col gap-6">
              <ResultsBar
                count={filteredRooms.length}
                total={rooms.length}
                canReset={filtersActive}
                onReset={resetFilters}
                view={roomView}
                onViewChange={setRoomView}
              >
                <RoomSortSelect value={sort} onChange={setSort} />
              </ResultsBar>

              {filteredRooms.length === 0 ? (
                <div className="flex flex-col items-center gap-4 bg-uzh-tint px-6 py-16 text-center">
                  <TopicLocation className="size-14 text-uzh-blue" />
                  <h2 className="text-2xl">No room matches all of your wishes</h2>
                  <p className="max-w-lg text-base text-uzh-body">
                    Try removing one of the filters above — for example a different location, or a
                    larger number of people.
                  </p>
                  <Button onClick={resetFilters}>Clear all filters</Button>
                </div>
              ) : roomView === "grid" ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {filteredRooms.map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      availability={isExternal ? undefined : getRoomAvailability(busySlots, room.id, browseDateKey)}
                      onSelect={(r) => openRoom(r)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {filteredRooms.map((room) => (
                    <RoomListItem
                      key={room.id}
                      room={room}
                      availability={isExternal ? undefined : getRoomAvailability(busySlots, room.id, browseDateKey)}
                      onSelect={(r) => openRoom(r)}
                    />
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {!isExternal && (
            <TabsContent value="calendar" className="mt-0">
              <CalendarView
                rooms={rooms}
                busySlots={busySlots}
                onSelectSlot={(room, date, time) => openRoom(room, date, time)}
                onSelectRoom={(room, date) => openRoom(room, date)}
                roomTypes={roomTypes}
                roomTypeSlug={roomTypeSlug}
                onRoomTypeChange={setRoomTypeSlug}
                capacityRange={capacityRange}
                onCapacityRangeChange={setCapacityRange}
                sort={sort}
                onSortChange={setSort}
              />
            </TabsContent>
          )}
        </Tabs>
      </Container>

      <RoomDetailDialog
        room={selectedRoom}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        profile={profile}
        busySlots={busySlots}
        initialDate={prefill.date}
        initialStartTime={prefill.start}
        onBookingChange={refreshAvailability}
      />
    </>
  );
}
