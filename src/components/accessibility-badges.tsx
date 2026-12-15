import type { Accessibility } from "@/lib/rooms";
import { cn } from "@/lib/utils";

/**
 * Accessibility facts as written-out tags rather than icon-only badges —
 * "Step-free access" is understood at a glance, a wheelchair glyph alone
 * often isn't.
 */
export function AccessibilityBadges({
  accessibility,
  className,
}: {
  accessibility: Accessibility;
  className?: string;
}) {
  const tags = [
    accessibility.wheelchairAccessible && {
      key: "step-free",
      label: "Step-free access",
      tone: "bg-uzh-tint text-uzh-blue",
    },
    accessibility.hearingLoop && {
      key: "hearing",
      label: "Hearing loop",
      tone: "bg-uzh-tint text-uzh-blue",
    },
    accessibility.stepsInsideRoom === true && {
      key: "steps-inside",
      label: "Steps inside the room",
      tone: "bg-uzh-gold-1 text-uzh-ink",
    },
  ].filter(Boolean) as { key: string; label: string; tone: string }[];

  if (tags.length === 0) return null;

  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Accessibility">
      {tags.map((t) => (
        <li key={t.key} className={cn("uzh-tag", t.tone)}>
          {t.label}
        </li>
      ))}
    </ul>
  );
}
