"use client";

import { useCallback, useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Callout } from "@/components/explainer";
import { TopicFeedback } from "@/components/uzh-icons";
import { createClient } from "@/lib/supabase/client";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_MESSAGE_MAX,
  getFeedback,
  type FeedbackCategory,
  type FeedbackItem,
} from "@/lib/data/feedback";
import {
  deleteFeedbackAction,
  replyToFeedbackAction,
  submitFeedbackAction,
} from "@/actions/feedback-actions";

const CATEGORY_STYLE: Record<FeedbackCategory, string> = {
  idea: "bg-uzh-tint text-uzh-blue",
  problem: "bg-uzh-orange-1 text-uzh-orange-5",
  question: "bg-uzh-gold-1 text-uzh-ink",
  praise: "bg-uzh-apple-1 text-uzh-apple-5",
};

const textareaClassName =
  "w-full resize-y border border-input bg-white px-3.5 py-2.5 text-base text-uzh-ink outline-none placeholder:text-uzh-grey-3 focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue";

interface FeedbackDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSuperAdmin: boolean;
  onOpenGuide: () => void;
}

export function FeedbackDrawer({ open, onOpenChange, isSuperAdmin, onOpenGuide }: FeedbackDrawerProps) {
  const [tab, setTab] = useState("share");
  const [items, setItems] = useState<FeedbackItem[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<FeedbackCategory>("idea");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await getFeedback(createClient()));
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getFeedback(createClient())
      .then((result) => {
        if (cancelled) return;
        setItems(result);
        setLoadError(false);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const submit = async () => {
    setSending(true);
    const { error } = await submitFeedbackAction({ name, category, message });
    setSending(false);
    if (error) {
      toast.error("Couldn't send your feedback", { description: error });
      return;
    }
    toast.success("Thank you!", { description: "Your feedback is now on the wall." });
    setMessage("");
    setTab("wall");
    void load();
  };

  const remaining = FEEDBACK_MESSAGE_MAX - message.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-0 right-0 left-auto h-dvh max-h-dvh w-full max-w-lg translate-x-0 translate-y-0 content-start gap-4 overflow-y-auto p-6 sm:max-w-lg"
      >
        <DialogHeader>
          <TopicFeedback className="size-12 text-uzh-blue" />
          <DialogTitle className="pr-24">
            Feedback &amp; ideas
          </DialogTitle>
          <DialogDescription>
            Tell us what you liked, what was confusing, or what you are missing. You don&apos;t need an
            account.
          </DialogDescription>
        </DialogHeader>

        <Callout tone="demo">
          This is a <strong>demo</strong> built with the help of AI to show what&apos;s possible —
          some things are left out on purpose (for example signing in with your UZH Microsoft
          account).{" "}
          <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onOpenGuide();
              }}
              className="font-semibold underline underline-offset-2 hover:text-uzh-blue"
            >
              See what works and what doesn&apos;t
            </button>
            .
        </Callout>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="share" className="flex-1">
              Leave feedback
            </TabsTrigger>
            <TabsTrigger value="wall" className="flex-1">
              Feedback wall{items ? ` (${items.length})` : ""}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="share" className="mt-3 flex flex-col gap-4">
            <div>
              <p className="mb-2 text-base font-semibold text-uzh-ink">What kind of feedback?</p>
              <div className="grid grid-cols-2 gap-2">
                {FEEDBACK_CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={category === c.value}
                    onClick={() => setCategory(c.value)}
                    className={cn(
                      "border-2 px-3 py-2.5 text-left transition-colors",
                      category === c.value
                        ? "border-uzh-blue bg-uzh-tint"
                        : "border-uzh-light-grey-5 bg-white hover:border-uzh-blue",
                    )}
                  >
                    <span className="block text-base font-semibold text-uzh-ink">{c.label}</span>
                    <span className="block text-sm text-uzh-body">{c.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="fb-message" className="mb-1.5 block text-base font-semibold text-uzh-ink">
                Your feedback
              </Label>
              <textarea
                id="fb-message"
                rows={6}
                maxLength={FEEDBACK_MESSAGE_MAX}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What would make this better for you?"
                className={textareaClassName}
              />
              <p className="mt-1 text-right text-sm text-uzh-body">
                {remaining} characters left
              </p>
            </div>

            <div>
              <Label htmlFor="fb-name" className="mb-1.5 block text-base font-semibold text-uzh-ink">
                Your name (optional)
              </Label>
              <Input
                id="fb-name"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Leave blank to stay anonymous"
              />
              <p className="mt-1 text-sm text-uzh-body">
                Feedback is public on the wall. Please don&apos;t include personal or confidential
                information.
              </p>
            </div>

            <Button
              className="w-full"
              disabled={sending || message.trim().length < 3}
              onClick={() => void submit()}
            >
              {sending ? "Sending…" : "Send feedback"}
            </Button>
          </TabsContent>

          <TabsContent value="wall" className="mt-3 flex flex-col gap-3">
            {loadError ? (
              <p className="bg-uzh-orange-1 px-4 py-3 text-base text-uzh-ink">
                Couldn&apos;t load the wall right now — please try again in a moment.
              </p>
            ) : items === null ? (
              <p className="py-6 text-center text-base text-uzh-body">Loading…</p>
            ) : items.length === 0 ? (
              <p className="py-6 text-center text-base text-uzh-body">
                Nothing here yet — be the first to leave feedback.
              </p>
            ) : (
              items.map((item) => (
                <FeedbackCard key={item.id} item={item} isSuperAdmin={isSuperAdmin} onChanged={load} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function FeedbackCard({
  item,
  isSuperAdmin,
  onChanged,
}: {
  item: FeedbackItem;
  isSuperAdmin: boolean;
  onChanged: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.reply ?? "");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const category = FEEDBACK_CATEGORIES.find((c) => c.value === item.category);

  const saveReply = async () => {
    setBusy(true);
    const { error } = await replyToFeedbackAction({ id: item.id, reply: draft });
    setBusy(false);
    if (error) {
      toast.error("Couldn't save the reply", { description: error });
      return;
    }
    setEditing(false);
    toast.success(draft.trim() ? "Reply published" : "Reply removed");
    await onChanged();
  };

  const remove = async () => {
    setBusy(true);
    const { error } = await deleteFeedbackAction(item.id);
    setBusy(false);
    if (error) {
      toast.error("Couldn't delete that", { description: error });
      return;
    }
    await onChanged();
  };

  return (
    <article className="uzh-card p-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={cn(
            "uzh-tag",
            CATEGORY_STYLE[item.category],
          )}
        >
          {category?.label}
        </span>
        {item.pinned && (
          <span className="uzh-tag bg-uzh-blue text-white">
            Pinned
          </span>
        )}
        <span className="ml-auto text-sm text-uzh-body">
          {item.authorName || "Anonymous"} · {format(parseISO(item.createdAt), "d MMM yyyy")}
        </span>
      </div>
      <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-uzh-ink">{item.message}</p>

      {item.reply && !editing && (
        <div className="mt-3 bg-uzh-tint p-3">
          <div>
            <p className="text-sm font-semibold text-uzh-blue">
              Reply from the team
              {item.repliedAt ? ` · ${format(parseISO(item.repliedAt), "d MMM yyyy")}` : ""}
            </p>
            <p className="mt-1 whitespace-pre-line text-base leading-relaxed text-uzh-ink">
              {item.reply}
            </p>
          </div>
        </div>
      )}

      {isSuperAdmin && (
        <div className="mt-3 border-t border-uzh-light-grey-3 pt-3">
          {editing ? (
            <div className="flex flex-col gap-2">
              <textarea
                rows={4}
                maxLength={2000}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a public reply…"
                className={textareaClassName}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => void saveReply()}
                >
                  {busy ? "Saving…" : "Publish reply"}
                </Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                {item.reply ? "Edit reply" : "Reply"}
              </Button>
              {confirmDelete ? (
                <>
                  <Button size="sm" variant="destructive" disabled={busy} onClick={() => void remove()}>
                    Delete for everyone
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                    Keep
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}>
                  Delete
                </Button>
              )}
              <span className="ml-auto text-sm text-uzh-body">Super admin</span>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
