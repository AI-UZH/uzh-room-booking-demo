import Image from "next/image";
import { AccessibilityBadges } from "@/components/accessibility-badges";
import { AvailabilityTag } from "@/components/availability-tag";
import { UiArrowRight } from "@/components/uzh-icons";
import type { RoomAvailability } from "@/lib/schedule";
import type { Room } from "@/lib/rooms";

interface RoomListItemProps {
  room: Room;
  availability?: RoomAvailability;
  onSelect: (room: Room) => void;
}

/** Compact row — same information as RoomCard, for scanning many rooms at once. */
export function RoomListItem({ room, availability, onSelect }: RoomListItemProps) {
  return (
    <article className="uzh-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-uzh-light-grey-2 sm:w-36">
        <Image src={room.image} alt={room.imageAlt} fill sizes="144px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        {room.roomType && <p className="uzh-kicker">{room.roomType.name}</p>}
        <h3 className="text-lg leading-snug">{room.name}</h3>
        <p className="mt-0.5 text-base text-uzh-body">
          {room.address} · {room.building} · <strong className="text-uzh-ink">up to {room.capacity} people</strong>
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {availability && <AvailabilityTag availability={availability} />}
          {room.requiresApproval && (
            <span className="uzh-tag bg-uzh-light-grey-2 text-uzh-ink">Needs approval</span>
          )}
          <AccessibilityBadges accessibility={room.accessibility} className="contents" />
        </div>
      </div>
      <button
        type="button"
        onClick={() => onSelect(room)}
        className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full border-2 border-uzh-blue px-5 text-base font-semibold text-uzh-blue transition-colors hover:bg-uzh-blue hover:text-white"
        aria-label={`See details and book ${room.name}`}
      >
        Details and booking
        <UiArrowRight className="size-5" />
      </button>
    </article>
  );
}
