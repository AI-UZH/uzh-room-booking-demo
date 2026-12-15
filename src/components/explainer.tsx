import type { ComponentType, ReactNode, SVGProps } from "react";
import { UiChevronDown, UiError, UiSuccess } from "@/components/uzh-icons";
import { cn } from "@/lib/utils";

type Tone = "note" | "good" | "warning" | "important" | "demo";

const TONES: Record<Tone, { box: string; icon: string }> = {
  note: { box: "bg-uzh-tint", icon: "text-uzh-blue" },
  good: { box: "bg-uzh-apple-1", icon: "text-uzh-apple-5" },
  warning: { box: "bg-uzh-gold-1", icon: "text-uzh-gold-5" },
  important: { box: "bg-uzh-orange-1", icon: "text-uzh-orange-5" },
  demo: { box: "bg-uzh-gold-1", icon: "text-uzh-ink" },
};

/**
 * Tinted callout with an icon (UZH Frontend Style Guide: tint-1 fill, no edge
 * stripes). Used for every explainer and demo notice in the app so they all
 * look and read the same.
 */
export function Callout({
  tone = "note",
  title,
  children,
  icon: Icon,
  className,
  action,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  className?: string;
  action?: ReactNode;
}) {
  const t = TONES[tone];
  const DefaultIcon = tone === "good" ? UiSuccess : UiError;
  const ShownIcon = Icon ?? DefaultIcon;
  return (
    <div className={cn("flex gap-3 p-4 sm:p-5", t.box, className)} role="note">
      <ShownIcon
        className={cn("mt-0.5 size-6 shrink-0", t.icon, !Icon && tone === "note" && "rotate-180")}
      />
      <div className="min-w-0 flex-1 text-base leading-relaxed text-uzh-ink">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-1", "text-uzh-ink")}>{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

/**
 * A plain-language "What does this mean?" explainer that opens in place.
 * Built on <details> so it works without JavaScript and with screen readers.
 */
export function HelpTip({
  question,
  children,
  className,
  defaultOpen = false,
}: {
  question: ReactNode;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
}) {
  return (
    <details className={cn("group", className)} open={defaultOpen || undefined}>
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 font-semibold text-uzh-link underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-uzh-link text-sm leading-none"
        >
          ?
        </span>
        <span>{question}</span>
        <UiChevronDown className="size-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-2 border-l-0 bg-uzh-tint p-4 text-base leading-relaxed text-uzh-ink">
        {children}
      </div>
    </details>
  );
}

/** Numbered step marker, shared by the booking form and the help guide. */
export function StepNumber({ n, active = true }: { n: number; active?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-base font-bold",
        active ? "bg-uzh-blue text-white" : "bg-uzh-light-grey-3 text-uzh-body",
      )}
    >
      {n}
    </span>
  );
}

/** Small "Demo" tag so every result screen carries the reminder. */
export function DemoTag({ className }: { className?: string }) {
  return (
    <span className={cn("uzh-tag bg-uzh-gold-1 text-uzh-ink", className)}>
      <span aria-hidden="true" className="size-2 bg-uzh-gold-4" />
      Demo
    </span>
  );
}
