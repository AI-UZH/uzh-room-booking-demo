import Link from "next/link";

const CAMPUS_CULTURE_URL =
  "https://www.campuskultur.uzh.ch/de/campusnutzung-und-bewilligungen/raeume/lehr-und-veranstaltungsraeume/raeumlichkeiten/eventraeume.html";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-uzh-light-grey-3 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-8 text-sm text-uzh-body md:px-10 xl:px-[100px]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="font-semibold text-uzh-ink">Universität Zürich | UZH.ai</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/" className="uzh-link">
              Find a room
            </Link>
            <a href="https://www.uzh.ai" target="_blank" rel="noreferrer" className="uzh-link">
              About UZH.ai
            </a>
          </nav>
        </div>
        <p className="max-w-4xl">
          <strong className="text-uzh-ink">Demonstration only.</strong> This room booking demo was
          built by UZH.ai with the help of AI to show what modern, AI-assisted software development
          can achieve. It is not an official UZH service and is not connected to the real room
          reservation system. Room, accessibility and 360° data adapted from{" "}
          <a href={CAMPUS_CULTURE_URL} target="_blank" rel="noreferrer" className="uzh-link">
            Campus Culture UZH
          </a>{" "}
          and{" "}
          <a href="https://www.uniability.uzh.ch/de.html" target="_blank" rel="noreferrer" className="uzh-link">
            Uniability
          </a>
          .
        </p>
        <p className="text-xs">
          Icons: MELS, University of Zurich (www.div.uzh.ch), CC BY-NC-ND 4.0
        </p>
      </div>
    </footer>
  );
}
