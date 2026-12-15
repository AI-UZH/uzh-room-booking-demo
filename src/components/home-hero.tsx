import Image from "next/image";
import Link from "next/link";
import { SiteStats } from "@/components/site-stats";
import { Container } from "@/components/site/page-shell";
import { TopicCalendar, TopicLocation, TopicEvaluationSurvey } from "@/components/uzh-icons";

const STEPS = [
  {
    icon: TopicLocation,
    title: "Find a room",
    text: "Filter by size, place and accessibility, and look at photos.",
  },
  {
    icon: TopicCalendar,
    title: "Pick a day and time",
    text: "Free times are shown clearly. Taken times can't be chosen.",
  },
  {
    icon: TopicEvaluationSurvey,
    title: "Send your booking",
    text: "Most rooms are confirmed at once. Large halls are checked by a person first.",
  },
];

/** Start page welcome: what this is, how it works in three steps, and why the demo exists. */
export function HomeHero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="border-b border-uzh-light-grey-3 bg-uzh-tint">
      <Container className="grid grid-cols-1 gap-10 py-10 lg:grid-cols-12 lg:gap-8 lg:py-14">
        <div className="lg:col-span-7">
          <p className="uzh-kicker mb-2">UZH.ai demo · Room booking</p>
          <h1 className="text-[2rem] sm:text-[2.625rem]">
            Find and book a room at the University of Zurich
          </h1>
          <p className="mt-4 max-w-2xl text-xl leading-relaxed text-uzh-body">
            Welcome! This page helps you find a suitable room for a lecture, a meeting or an event —
            and book it in a few simple steps. You can&apos;t break anything: it&apos;s a demo.
          </p>

          <ol className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2">
                <step.icon className="size-12 text-uzh-blue" />
                <p className="text-lg font-semibold text-uzh-ink">
                  <span className="sr-only">Step {i + 1}: </span>
                  {i + 1}. {step.title}
                </p>
                <p className="text-base text-uzh-body">{step.text}</p>
              </li>
            ))}
          </ol>

          {!signedIn && (
            <p className="mt-8 max-w-2xl text-base text-uzh-ink">
              <strong>Just looking?</strong> You can browse every room without an account. To see
              free times and book, <Link href="/login" className="uzh-link">log in</Link> or use{" "}
              <strong>Try a demo account</strong> at the top of the page — no email needed.
            </p>
          )}
        </div>

        <aside className="bg-uzh-blue-5 p-6 text-white sm:p-8 lg:col-span-5" aria-labelledby="ai-demo-heading">
          <Image
            src="/images/uzhai-square-neg.svg"
            alt="UZH.ai"
            width={83}
            height={60}
            className="h-14 w-auto"
          />
          <h2 id="ai-demo-heading" className="mt-6 text-2xl text-white">
            Built with AI, to show what&apos;s possible
          </h2>
          <p className="mt-3 text-base leading-relaxed text-uzh-blue-1">
            Everything you see here — the room search, bookings, approvals and confirmation emails —
            was created by a small UZH.ai team working together with AI, in a fraction of the time
            such software usually takes.
          </p>
          <p className="mt-3 text-base leading-relaxed text-uzh-blue-1">
            It is <strong className="text-white">a demonstration only</strong>: it is not connected
            to the university&apos;s real room reservations, and no room is actually reserved.
          </p>
          <SiteStats />
        </aside>
      </Container>
    </section>
  );
}
