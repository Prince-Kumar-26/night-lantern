import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title: "How to Choose a Safe Anonymous Chat for Night Support — NightLantern",
  description:
    "Five practical things to look for before opening an anonymous night chat: no gender filters, text-first calm, rapid-skip protection, and real crisis helplines.",
  alternates: { canonical: "/guides/how-to-choose-night-chat" },
  openGraph: {
    title: "How to Choose a Safe Anonymous Chat for Night Support",
    description:
      "Five things to check before opening an anonymous night chat: intent matching, text-first calm, and crisis helplines.",
    url: "/guides/how-to-choose-night-chat",
    type: "article",
  },
};

const CRITERIA = [
  {
    title: "1. Look for Intent Matching, Not Gender Filters",
    body: "Sites that sort strangers by gender inevitably attract flirting and 2-second skipping. Choose spaces that ask what kind of conversation you want (listening, venting, or quiet company).",
  },
  {
    title: "2. Start Text-Only When You Feel Vulnerable",
    body: "Video and voice expose your surroundings and add social pressure at 2 AM. Text-only chat lets you take your time, think clearly, and leave peacefully anytime.",
  },
  {
    title: "3. Check How Anonymity Actually Works",
    body: "Avoid platforms that force public profiles, real names, or phone numbers just to vent. Even if optional accounts exist for saving notes, chatting should stay anonymous.",
  },
  {
    title: "4. Verify Active Safety & Anti-Abuse Guardrails",
    body: "A safe platform gives you one-tap reporting/blocking and filters out harassment or sexual solicitation before it reaches your screen.",
  },
  {
    title: "5. Make Sure Crisis Resources Are Visible (Not Hidden)",
    body: "Peer chat is wonderful for loneliness and everyday stress, but it is never a replacement for clinical crisis care. Reputable platforms surface free helplines like 988, 14416, 116 123, and findahelpline.com immediately when someone is in danger.",
  },
];

export default function ChooseNightChatPage() {
  return (
    <SubpageShell>
      <article className="space-y-8">
        <header className="space-y-3">
          <Link
            href="/guides"
            className="text-xs font-medium text-amber-400 hover:underline"
          >
            ← All Guides
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-[#f5f2eb] sm:text-4xl">
            How to Choose a Safe Anonymous Chat for Late-Night Support
          </h1>
          <p className="text-sm leading-relaxed text-stone-400">
            Not all anonymous chat rooms are built for mental clarity. Use this
            5-point checklist before sharing what&apos;s on your mind at night.
          </p>
        </header>

        <div className="space-y-4">
          {CRITERIA.map((item) => (
            <section
              key={item.title}
              className="rounded-2xl border border-amber-200/10 bg-[#121116]/85 p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <h2 className="text-base font-semibold text-[#f5f2eb]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
                    {item.body}
                  </p>
                </div>
              </div>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-800 bg-[#121116]/85 p-5">
          <div className="text-xs text-stone-300">
            See how NightLantern implements all five safeguards on our{" "}
            <Link href="/safety" className="text-amber-300 underline">
              Safety &amp; Privacy page
            </Link>
            .
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
          >
            Try NightLantern Free
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </article>
    </SubpageShell>
  );
}
