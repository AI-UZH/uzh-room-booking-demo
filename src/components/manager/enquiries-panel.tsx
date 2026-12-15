"use client";

import { useState } from "react";
import { toast } from "sonner";
import { setEnquiryStatusAction } from "@/actions/enquiry-actions";
import { Callout } from "@/components/explainer";
import { FilterPillGroup } from "@/components/filter-pill-group";
import { Button } from "@/components/ui/button";
import { TopicContact } from "@/components/uzh-icons";
import type { AppEnquiry, EnquiryStatus } from "@/lib/data/enquiries";
import { ago, stamp } from "@/components/manager/format";
import { cn } from "@/lib/utils";

const STATUS: Record<EnquiryStatus, { label: string; tone: string }> = {
  new: { label: "New", tone: "bg-uzh-gold-1 text-uzh-ink" },
  responded: { label: "Answered", tone: "bg-uzh-apple-1 text-uzh-apple-5" },
  closed: { label: "Closed", tone: "bg-uzh-light-grey-2 text-uzh-body" },
};

/** Questions from visitors without an account ("Write to the room team"). */
export function EnquiriesPanel({
  enquiries,
  onChange,
}: {
  enquiries: AppEnquiry[];
  onChange: (id: string, status: EnquiryStatus) => void;
}) {
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [busyId, setBusyId] = useState<string | null>(null);
  const shown = enquiries.filter((e) => filter === "all" || e.status === "new");

  const setStatus = async (e: AppEnquiry, status: EnquiryStatus) => {
    setBusyId(e.id);
    const { error } = await setEnquiryStatusAction(e.id, status);
    setBusyId(null);
    if (error) {
      toast.error("Couldn't update this question", { description: error });
      return;
    }
    onChange(e.id, status);
    toast.success(status === "new" ? "Moved back to new questions" : `Marked as ${STATUS[status].label.toLowerCase()}`);
  };

  return (
    <div className="flex flex-col gap-6">
      <Callout title="How to answer a question">
        Choose <strong>Reply by email</strong> — your email program opens with the address and subject
        already filled in. Afterwards, mark the question as answered so colleagues know it&apos;s
        taken care of.
      </Callout>

      <FilterPillGroup
        label="Show"
        value={filter}
        onChange={(v) => setFilter(v as "open" | "all")}
        options={[
          { value: "open", label: `Only new questions (${enquiries.filter((e) => e.status === "new").length})` },
          { value: "all", label: `All questions (${enquiries.length})` },
        ]}
      />

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 bg-uzh-tint px-6 py-14 text-center">
          <TopicContact className="size-14 text-uzh-blue" />
          <h3 className="text-xl">No new questions</h3>
          <p className="text-base text-uzh-body">When a guest writes to the room team, the message appears here.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {shown.map((e) => {
            const subject = encodeURIComponent(`Your question about ${e.roomName ?? "a room"} at UZH`);
            const body = encodeURIComponent(`Dear ${e.name},\n\nThank you for your message:\n\n> ${e.message.replace(/\n/g, "\n> ")}\n\n`);
            return (
              <li key={e.id} className="uzh-card flex flex-col gap-4 p-5 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("uzh-tag", STATUS[e.status].tone)}>{STATUS[e.status].label}</span>
                    <span className="text-base text-uzh-body" title={stamp(e.createdAt)}>
                      {ago(e.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-xl">
                    {e.name} <span className="text-base font-normal text-uzh-body">asks about {e.roomName ?? "a room"}</span>
                  </h3>
                  <p className="mt-2 whitespace-pre-line bg-uzh-tint p-4 text-base text-uzh-ink">{e.message}</p>
                  <p className="mt-2 text-base text-uzh-body">
                    Email:{" "}
                    <a href={`mailto:${e.email}`} className="uzh-link">
                      {e.email}
                    </a>
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-2 lg:w-56">
                  <Button asChild>
                    <a href={`mailto:${e.email}?subject=${subject}&body=${body}`}>Reply by email</a>
                  </Button>
                  {e.status === "new" ? (
                    <Button variant="outline" disabled={busyId === e.id} onClick={() => void setStatus(e, "responded")}>
                      Mark as answered
                    </Button>
                  ) : (
                    <Button variant="outline" disabled={busyId === e.id} onClick={() => void setStatus(e, "new")}>
                      Mark as new again
                    </Button>
                  )}
                  {e.status !== "closed" && (
                    <Button variant="ghost" size="sm" disabled={busyId === e.id} onClick={() => void setStatus(e, "closed")}>
                      Close without answer
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
