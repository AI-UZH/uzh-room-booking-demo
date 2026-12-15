import type { Room, RoomType, SeatingStyle } from "@/lib/rooms";
import type { Database } from "@/lib/supabase/types";

type RoomRow = Database["public"]["Tables"]["rooms"]["Row"];
type BuildingRow = Database["public"]["Tables"]["buildings"]["Row"];
type RoomTypeRow = Database["public"]["Tables"]["room_types"]["Row"];

export type RoomJoinRow = RoomRow & {
  buildings: BuildingRow;
  room_types: RoomTypeRow | null;
};

/**
 * Only local images are allowed (next/image refuses unknown hosts, which
 * would crash the whole room list), so anything else — including an empty
 * image field on a newly created room — falls back to a placeholder.
 */
const PLACEHOLDER_IMAGE = "/images/room-placeholder.svg";
function safeImage(url: string | null | undefined): string {
  return url && url.startsWith("/") ? url : PLACEHOLDER_IMAGE;
}

/**
 * UZH moved the events department's site from del.uzh.ch to
 * campuskultur.uzh.ch; the old host now redirects to a dead address
 * (www.del.uzh.ch), which broke every 360° tour. Paths stayed the same, so
 * old URLs are rewritten here (migration 20260916000021 fixes the data too).
 */
export function fixUzhRoomUrl(url: string): string {
  return url
    .replace(/^https?:\/\/(www\.)?del\.uzh\.ch\//i, (m) =>
      /www\./i.test(m) ? "https://www.campuskultur.uzh.ch/" : "https://campuskultur.uzh.ch/",
    )
    .replace(/\/static\/rooms\/\/+/, "/static/rooms/");
}

/** The one place a Supabase `rooms` row becomes the app's `Room` shape. */
export function dbRoomToRoom(row: RoomJoinRow): Room {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    shortCode: row.short_code,
    buildingId: row.building_id,
    building: row.buildings.campus,
    address: row.buildings.address,
    capacity: row.capacity,
    description: row.description,
    features: row.features,
    image: safeImage(row.image_url),
    imageAlt: row.image_alt || row.name,
    imageCredit: row.image_credit ?? undefined,
    accessibility: {
      wheelchairAccessible: row.wheelchair_accessible,
      hearingLoop: row.hearing_loop,
      stepsInsideRoom: row.steps_inside_room ?? undefined,
      doorWidthCm: row.door_width_cm ?? undefined,
      reservedWheelchairSeats: row.reserved_wheelchair_seats ?? undefined,
      notes: row.accessibility_notes ?? undefined,
    },
    accessibilityDetails: (row.accessibility_details as Record<string, string> | null) ?? undefined,
    amenities: {
      seatingStyle: row.seating_style as SeatingStyle[],
      projector: row.has_projector,
      whiteboard: row.has_whiteboard,
      videoConferencing: row.has_video_conferencing,
      naturalLight: row.has_natural_light,
    },
    sourceUrl: row.source_url ? fixUzhRoomUrl(row.source_url) : "",
    uniabilityUrl: row.uniability_url ?? undefined,
    visual3dUrls: row.visual_3d_urls.map(fixUzhRoomUrl),
    roomType: row.room_types
      ? { slug: row.room_types.slug, name: row.room_types.name, description: row.room_types.description }
      : null,
    requiresApproval: row.requires_approval,
    isActive: row.is_active,
  };
}

export function roomTypeRowToRoomType(row: RoomTypeRow): RoomType {
  return { slug: row.slug, name: row.name, description: row.description };
}
