"use client";

import { Callout, StepNumber } from "@/components/explainer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TopicArtificialIntelligence, UiSuccess } from "@/components/uzh-icons";

const STEPS: { title: string; text: string }[] = [
  {
    title: "Find a room",
    text: "On the start page, say how many people are coming, where, and what you need (for example step-free access). The list of rooms updates straight away.",
  },
  {
    title: "Open the room",
    text: "Choose “See details and book” to see photos, a 360° view and detailed accessibility information.",
  },
  {
    title: "Log in",
    text: "To see free times you need to be logged in. In this demo, “Try a demo account” logs you in with one click.",
  },
  {
    title: "Choose a day and a time",
    text: "Free times can be selected; taken times are greyed out. Then press the big blue button at the bottom.",
  },
  {
    title: "Done — check your email",
    text: "You receive a confirmation email. Under “My bookings” you can change or cancel the booking at any time.",
  },
];

const WORKS = [
  "Searching 120+ real UZH rooms with photos, 360° views and accessibility data",
  "Creating an account (with email confirmation) or using a one-click demo account",
  "Booking with live free times, and approval by a room manager for large halls",
  "Confirmation emails with a calendar entry for Outlook, Google and Apple",
  "Changing and cancelling bookings; a Requests page for room managers",
];

const SIMULATED: { title: string; why: string }[] = [
  {
    title: "Signing in with your UZH Microsoft account",
    why: "This needs approval from UZH IT. The demo uses email and password instead.",
  },
  {
    title: "Real room reservations",
    why: "Bookings live only in this demo. Nothing reaches the real UZH room system or anybody's calendar.",
  },
  {
    title: "Billing, equipment orders and repeating bookings",
    why: "These need real back-office systems — more than a demonstration should pretend to do.",
  },
  {
    title: "Keeping data",
    why: "Demo data can be reset at any time. Emails come from a test sender, so check your spam folder.",
  },
];

interface DemoGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenFeedback: () => void;
}

/** First-visit welcome and the "Help" page: what this is, how to use it, what's real. */
export function DemoGuide({ open, onOpenChange, onOpenFeedback }: DemoGuideProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 sm:max-w-3xl">
        <DialogHeader className="pr-24">
          <p className="uzh-kicker">Help · UZH.ai demo</p>
          <DialogTitle className="text-3xl">Welcome! Here&apos;s how this works</DialogTitle>
          <DialogDescription className="text-lg">
            This website shows how booking a room at the University of Zurich could feel: simple,
            clear and friendly. Take your time — you can&apos;t break anything.
          </DialogDescription>
        </DialogHeader>

        <Callout tone="demo" icon={TopicArtificialIntelligence} title="This is a demonstration, built with AI">
          It is <strong>not</strong> the university&apos;s real booking system, and no room is ever
          really reserved. A small UZH.ai team built it together with AI in a fraction of the usual
          time — to show colleagues what AI-assisted software development makes possible.
        </Callout>

        <section aria-labelledby="guide-steps">
          <h3 id="guide-steps" className="text-xl">
            Booking a room in five steps
          </h3>
          <ol className="mt-4 flex flex-col gap-4">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <StepNumber n={i + 1} />
                <div>
                  <p className="text-lg font-semibold text-uzh-ink">{step.title}</p>
                  <p className="text-base text-uzh-body">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="bg-uzh-apple-1 p-5" aria-labelledby="guide-works">
            <h3 id="guide-works" className="text-lg">
              What really works
            </h3>
            <ul className="mt-3 flex flex-col gap-2 text-base text-uzh-ink">
              {WORKS.map((item) => (
                <li key={item} className="flex gap-2">
                  <UiSuccess className="mt-0.5 size-5 shrink-0 text-uzh-apple-5" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section className="bg-uzh-light-grey-1 p-5 ring-1 ring-uzh-light-grey-3" aria-labelledby="guide-sim">
            <h3 id="guide-sim" className="text-lg">
              Left out on purpose — and why
            </h3>
            <ul className="mt-3 flex flex-col gap-3 text-base text-uzh-ink">
              {SIMULATED.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}.</strong> {item.why}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <Callout title="Tip: make everything bigger">
          Hold <kbd className="font-semibold">Ctrl</kbd> (on a Mac: <kbd className="font-semibold">Cmd</kbd>)
          and press <kbd className="font-semibold">+</kbd> to enlarge the page. Press{" "}
          <kbd className="font-semibold">0</kbd> instead of + to go back to normal.
        </Callout>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button size="lg" className="flex-1" onClick={() => onOpenChange(false)}>
            Start exploring
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              onOpenFeedback();
            }}
          >
            Leave feedback
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
