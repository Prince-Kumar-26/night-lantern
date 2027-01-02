"use client";

import { useState } from "react";
import { CheckCircle2, MessageSquarePlus, X } from "lucide-react";

interface FeedbackModalProps {
  onClose: () => void;
  pageContext?: string;
}

const CATEGORIES = [
  { id: "idea", label: "Feature Idea" },
  { id: "bug", label: "Bug / Issue" },
  { id: "hearth", label: "Hearth AI" },
  { id: "design", label: "Design / UI" },
  { id: "general", label: "General" },
] as const;

export function FeedbackModal({
  onClose,
  pageContext = "/",
}: FeedbackModalProps) {
  const [category, setCategory] = useState<string>("idea");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (message.trim().length < 3) {
      setError("Please share at least a few words so we know what to improve.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message, pageContext }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not send feedback right now.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/80 px-4 backdrop-blur-sm">
      <div className="animate-modal-in w-full max-w-md rounded-3xl border border-amber-200/15 bg-[#121116] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-300">
              <MessageSquarePlus className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#f5f2eb]">
                Help shape NightLantern
              </h2>
              <p className="text-xs text-stone-400">
                Tell us what to add, fix, or remove.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="text-stone-400 hover:text-stone-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 flex flex-col items-center py-4 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-400" />
            <p className="mt-3 text-sm font-semibold text-[#f5f2eb]">
              Thank you for sharing this
            </p>
            <p className="mt-1 text-xs text-stone-400">
              Every piece of feedback is read directly to improve late-night
              conversations here.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-amber-300"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-medium text-stone-300">
                Topic
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CATEGORIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      category === item.id
                        ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                        : "border-stone-800 bg-[#0c0b10] text-stone-400 hover:border-stone-700 hover:text-stone-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="feedback-message"
                className="text-xs font-medium text-stone-300"
              >
                Your thoughts (100% anonymous)
              </label>
              <textarea
                id="feedback-message"
                rows={4}
                maxLength={500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What felt confusing, missing, or genuinely helpful tonight?"
                className="mt-1.5 w-full resize-none rounded-xl border border-stone-800 bg-[#0c0b10] px-3.5 py-2.5 text-sm text-[#f5f2eb] placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none"
              />
              <div className="mt-1 text-right text-[11px] text-stone-500">
                {message.length}/500
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-amber-300 disabled:opacity-60"
            >
              {submitting ? "Sending..." : "Send Feedback"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const RATINGS = [
  { id: "helped", label: "Helped" },
  { id: "okay", label: "Okay" },
  { id: "needs_work", label: "Needs work" },
] as const;

export function PostChatFeedbackCard({
  pageContext = "post_chat",
}: {
  pageContext?: string;
}) {
  const [rating, setRating] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating && note.trim().length < 3) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          category: "post_chat",
          message: note,
          pageContext,
        }),
      });
      if (!res.ok) {
        setError("Could not save right now.");
        return;
      }
      setSent(true);
    } catch {
      setError("Network error.");
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="mt-5 w-full rounded-2xl border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-center text-xs text-emerald-200">
        Thanks for the feedback—it helps us make NightLantern warmer.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-5 w-full rounded-2xl border border-stone-800/90 bg-[#0c0b10]/85 p-4 text-left"
    >
      <p className="text-xs font-medium text-stone-300">
        Quick check-in: how did tonight&apos;s chat feel?
      </p>
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {RATINGS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRating(r.id)}
            className={`rounded-xl border py-1.5 text-xs font-medium transition ${
              rating === r.id
                ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                : "border-stone-800 bg-[#121116] text-stone-400 hover:border-stone-700 hover:text-stone-200"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {(rating || note.length > 0) && (
        <div className="mt-2.5 space-y-2">
          <input
            type="text"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional: what should we add, fix, or remove?"
            className="w-full rounded-xl border border-stone-800 bg-[#121116] px-3 py-2 text-xs text-[#f5f2eb] placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none"
          />
          {error && <p className="text-[11px] text-rose-300">{error}</p>}
          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-xl border border-amber-400/40 bg-amber-500/10 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-50"
          >
            {sending ? "Saving..." : "Submit Feedback"}
          </button>
        </div>
      )}
    </form>
  );
}
