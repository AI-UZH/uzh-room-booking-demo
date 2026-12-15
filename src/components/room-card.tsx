import Image from "next/image";
import { AccessibilityBadges } from "@/components/accessibility-badges";
import { AvailabilityTag } from "@/components/availability-tag";
import { UiArrowRight, UiPin } from "@/components/uzh-icons";
import type { RoomAvailability } from "@/lib/schedule";
import type { Room } from "@/lib/rooms";

interface RoomCardProps {
  room: Room;
  /** Omit to hide availability entirely (e.g. for visitors who aren't logged in). */
  availability?: RoomAvailability;
  onSelect: (room: Room) => void;
}

/** Square UZH card with a clearly labelled button — the whole card is not a hidden click target. */
export function RoomCard({ room, availability, onSelect }: RoomCardProps) {
  return (
    <article className="uzh-card group flex flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-uzh-light-grey-2">
        <Image
          src={room.image}
          alt={room.imageAlt}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        {room.roomType && <p className="uzh-kicker">{room.roomType.name}</p>}
        <h3 className="text-xl leading-snug">{room.name}</h3>
        <dl className="flex flex-col gap-1 text-base text-uzh-body">
          <div className="flex items-start gap-2">
            <dt className="sr-only">Where</dt>
            <UiPin className="mt-1 size-4 shrink-0 text-uzh-blue" aria-hidden="true" />
            <dd>
              {room.address} <span className="text-uzh-grey-3">· {room.building}</span>
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="font-semibold text-uzh-ink">Seats:</dt>
            <dd>up to {room.capacity} people</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-1.5">
          {availability && <AvailabilityTag availability={availability} />}
          {room.requiresApproval && (
            <span className="uzh-tag bg-uzh-light-grey-2 text-uzh-ink">Needs approval</span>
          )}
        </div>
        <AccessibilityBadges accessibility={room.accessibility} />
        <button
          type="button"
          onClick={() => onSelect(room)}
          className="mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-uzh-blue px-5 text-base font-semibold text-uzh-blue transition-colors hover:bg-uzh-blue hover:text-white"
          aria-label={`See details and book ${room.name}`}
        >
          See details and book
          <UiArrowRight className="size-5" />
        </button>
      </div>
    </article>
  );
}
