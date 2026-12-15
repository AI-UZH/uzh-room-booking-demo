import type { EventRequestDetails } from "@/lib/event-request";
import { PARTICIPANTS_OPTIONS } from "@/lib/event-request";

function yesNo(v: boolean) {
  return v ? "Yes" : "No";
}

/** The Campus Culture event form, laid out for a room manager to scan. */
export function EventRequestSummary({ details }: { details: EventRequestDetails }) {
  const organizer = [
    details.organizerInstitute,
    details.organizerStreet,
    [details.organizerZip, details.organizerCity].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(", ");
  const billing = [
    details.billingInstitute,
    details.billingStreet,
    [details.billingZip, details.billingCity].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(", ");
  const contact = [
    [details.contactFirstName, details.contactName].filter(Boolean).join(" "),
    details.contactEmail,
    details.contactPhone,
  ]
    .filter(Boolean)
    .join(" · ");
  const participants = PARTICIPANTS_OPTIONS.find((o) => o.value === details.participants)?.label;

  const rows: [string, string | undefined][] = [
    ["Event type", details.eventType],
    ["How often", details.interval === "recurring" ? "Recurring event" : "One-time event"],
    ["Speakers", details.speakers],
    ["Organizer", organizer],
    ["Invoice to", billing],
    ["Contact person", contact],
    ["Who attends", participants],
    ["Open to the public", yesNo(details.freelyAccessible)],
    ["Participation fee", yesNo(details.participationFee)],
    ["Controversial or high-profile speakers", yesNo(details.controversialSpeakers)],
    ["Food or drinks", yesNo(details.catering)],
    ["Recording or live stream", yesNo(details.recordingRequested)],
    ["Agreed to the Code of Conduct", yesNo(details.agreedToTerms)],
  ];

  return (
    <div>
      <dl className="divide-y divide-uzh-light-grey-3 border border-uzh-light-grey-3 text-base">
        {rows
          .filter(([, v]) => v)
          .map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5 px-4 py-2 sm:flex-row sm:justify-between sm:gap-6">
              <dt className="text-uzh-body">{label}</dt>
              <dd className="font-semibold text-uzh-ink sm:text-right">{value}</dd>
            </div>
          ))}
      </dl>
      {details.comments && (
        <p className="mt-3 bg-uzh-tint p-4 text-base text-uzh-ink">
          <strong>Comments:</strong> {details.comments}
        </p>
      )}
    </div>
  );
}

/** The few answers that usually matter for a decision, as tags. */
export function EventRequestFlags({ details }: { details: EventRequestDetails }) {
  const flags = [
    details.eventType && { label: details.eventType, tone: "bg-uzh-tint text-uzh-blue" },
    details.participants !== "uzh_only" && { label: "External guests", tone: "bg-uzh-gold-1 text-uzh-ink" },
    details.catering && { label: "Food or drinks", tone: "bg-uzh-gold-1 text-uzh-ink" },
    details.controversialSpeakers && { label: "High-profile speakers", tone: "bg-uzh-orange-1 text-uzh-orange-5" },
    details.recordingRequested && { label: "Recording / stream", tone: "bg-uzh-light-grey-2 text-uzh-ink" },
    details.participationFee && { label: "Participation fee", tone: "bg-uzh-light-grey-2 text-uzh-ink" },
    !details.agreedToTerms && { label: "Code of Conduct not accepted", tone: "bg-uzh-orange-1 text-uzh-orange-5" },
  ].filter(Boolean) as { label: string; tone: string }[];
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Event form highlights">
      {flags.map((f) => (
        <li key={f.label} className={`uzh-tag ${f.tone}`}>
          {f.label}
        </li>
      ))}
    </ul>
  );
}
