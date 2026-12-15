"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface ReasonDialogConfig {
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  tone: "danger" | "positive";
  /** Ready-made sentences a manager can pick with one click. */
  suggestions: string[];
  placeholder: string;
}

/**
 * Asks for a short, optional message before a decision is sent. The
 * message goes into the email the person receives, so declining never
 * arrives without a reason.
 */
export function ReasonDialog({
  config,
  open,
  busy,
  onOpenChange,
  onConfirm,
}: {
  config: ReasonDialogConfig | null;
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (note: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {config && <ReasonForm key={config.title} config={config} busy={busy} onCancel={() => onOpenChange(false)} onConfirm={onConfirm} />}
      </DialogContent>
    </Dialog>
  );
}

function ReasonForm({
  config,
  busy,
  onCancel,
  onConfirm,
}: {
  config: ReasonDialogConfig;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  return (
    <>
      <DialogHeader className="pr-24">
        <DialogTitle>{config.title}</DialogTitle>
        <DialogDescription>{config.description}</DialogDescription>
      </DialogHeader>

      <div>
        <label htmlFor="decision-note" className="mb-1.5 block text-base font-semibold text-uzh-ink">
          Message to the person <span className="font-normal text-uzh-body">(optional, included in the email)</span>
        </label>
        <textarea
          id="decision-note"
          rows={4}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={config.placeholder}
          className="w-full resize-y border border-input bg-white px-3.5 py-2.5 text-base text-uzh-ink outline-none placeholder:text-uzh-grey-3 focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue"
        />
        {config.suggestions.length > 0 && (
          <div className="mt-3">
            <p className="text-sm font-semibold text-uzh-ink">Or pick a ready-made message:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {config.suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setNote(s)}
                  className="rounded-full border-2 border-uzh-light-grey-5 bg-white px-3 py-1.5 text-left text-sm text-uzh-ink hover:border-uzh-blue"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <DialogFooter>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Go back
        </Button>
        <Button
          variant={config.tone === "danger" ? "destructive-solid" : "success"}
          disabled={busy}
          onClick={() => onConfirm(note)}
        >
          {busy ? "One moment…" : config.confirmLabel}
        </Button>
      </DialogFooter>
    </>
  );
}
