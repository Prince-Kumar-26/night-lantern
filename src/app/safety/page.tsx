import type { Metadata } from "next";
import Link from "next/link";
import { Lock, PhoneCall, ShieldCheck } from "lucide-react";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title: "Safety, Privacy & Crisis Resources — NightLantern",
  description:
    "How NightLantern protects late-night users with ephemeral chats, 10-category risk & de-escalation guardrails, rapid-skip cooldowns, and free crisis helplines.",
  alternates: { canonical: "/safety" },
  openGraph: {
    title: "Safety, Privacy & Crisis Resources — NightLantern",
    description:
      "Ephemeral human chats, 10-category risk & de-escalation guardrails, and free 24/7 crisis helplines.",
    url: "/safety",
    type: "article",
  },
};

const HELPLINES = [
  {
    region: "US & Canada",
    name: "988 Suicide & Crisis Lifeline",
    contact: "Call or text 988 (24/7, free & confidential)",
  },
  {
    region: "India",
    name: "Tele-MANAS / Kiran Mental Health Helpline",
    contact: "Call 14416 or 1800-599-0019 (24/7, free)",
  },
  {
    region: "UK & Ireland",
    name: "Samaritans",
    contact: "Call 116 123 (24/7, free)",
  },
  {
    region: "International",
    name: "Find A Helpline",
    contact: "Visit findahelpline.com for free local support worldwide",
  },
];

export default function SafetyPage() {
  return (
    <SubpageShell>
      <article className="space-y-10">
        <header className="space-y-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Safety &amp; Privacy
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[#f5f2eb] sm:text-4xl">
            Built to be safe during vulnerable hours.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-stone-400">
            NightLantern is a free peer-support space, not licensed medical
            therapy. Every part of the platform—from text-only matching to
            automated crisis de-escalation—is designed to protect your privacy
            and safety.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="rounded-3xl border border-amber-200/10 bg-[#121116]/85 p-6">
            <Lock className="h-5 w-5 text-amber-400" />
            <h2 className="mt-3 text-lg font-semibold text-[#f5f2eb]">
              Privacy by Default
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-stone-400">
              <li>
                • <strong className="text-stone-200">Ephemeral Human Chats:</strong>{" "}
                1-on-1 conversations between people are never saved on our
                servers after you leave.
              </li>
              <li>
                • <strong className="text-stone-200">Optional Accounts:</strong>{" "}
                You never need an account to talk. Signing in is only used to
                save your own Hearth chats and private Memory Notes.
              </li>
              <li>
                • <strong className="text-stone-200">Zero-PII Lantern Cards:</strong>{" "}
                Shareable post-session cards never include usernames or chat
                messages.
              </li>
            </ul>
          </section>

          <section className="rounded-3xl border border-amber-200/10 bg-[#121116]/85 p-6">
            <ShieldCheck className="h-5 w-5 text-amber-300" />
            <h2 className="mt-3 text-lg font-semibold text-[#f5f2eb]">
              Active Guardrails &amp; Moderation
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-stone-400">
              <li>
                • <strong className="text-stone-200">No Gender-Hunting:</strong>{" "}
                Server-side filters block sexual solicitation and{" "}
                <code>m or f</code> screening before broadcast.
              </li>
              <li>
                • <strong className="text-stone-200">Rapid-Skip Cooldown:</strong>{" "}
                Repeated sub-30s exits trigger a 20-second cooldown to stop
                roulette behavior.
              </li>
              <li>
                • <strong className="text-stone-200">One-Tap Report:</strong>{" "}
                Immediately ends a human chat and blocks future re-matching
                between both sessions.
              </li>
            </ul>
          </section>
        </div>

        <section className="rounded-3xl border border-emerald-500/25 bg-emerald-950/20 p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <PhoneCall className="h-5 w-5 text-emerald-400" />
            <h2 className="text-xl font-semibold text-[#f5f2eb]">
              Free, Confidential Crisis Helplines
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-stone-300">
            If you or someone you know is in immediate danger or experiencing
            thoughts of self-harm, please reach out to trained crisis responders
            right now:
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {HELPLINES.map((line) => (
              <div
                key={line.name}
                className="rounded-2xl border border-emerald-500/20 bg-[#0c0b10]/80 p-4"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  {line.region}
                </span>
                <h3 className="mt-1 text-sm font-semibold text-[#f5f2eb]">
                  {line.name}
                </h3>
                <p className="mt-1 text-xs text-stone-300">{line.contact}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-3 text-xs">
          <Link
            href="/"
            className="rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-stone-950 transition hover:bg-amber-300"
          >
            Back to NightLantern
          </Link>
          <Link
            href="/guides/how-to-choose-night-chat"
            className="rounded-xl border border-stone-800 bg-[#121116] px-4 py-2.5 font-medium text-stone-300 transition hover:border-amber-400/50"
          >
            Read: How to Choose a Safe Night Chat
          </Link>
        </div>
      </article>
    </SubpageShell>
  );
}
