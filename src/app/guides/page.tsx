import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title: "Late-Night Support Guides - NightLantern",
  description:
    "Practical guides on coping with 2 AM loneliness, comparing anonymous chat vs peer support groups, and choosing a safe late-night conversation platform.",
  alternates: { canonical: "/guides" },
  openGraph: {
    title: "Late-Night Support Guides - NightLantern",
    description:
      "Guides on coping with 2 AM loneliness, comparing anonymous chat vs peer support groups, and choosing a safe night chat.",
    url: "/guides",
    type: "website",
  },
};

const GUIDES = [
  {
    href: "/guides/anonymous-chat-vs-peer-support",
    tag: "Comparison",
    title: "Anonymous Chat vs. Peer Support Groups for Late-Night Talk",
    description:
      "Why 2 AM conversations feel different, how random chat roulette compares to structured peer support, and where intent-based 1-on-1 matching fits.",
  },
  {
    href: "/guides/how-to-choose-night-chat",
    tag: "Safety Guide",
    title: "How to Choose a Safe Anonymous Chat for Late-Night Support",
    description:
      "A practical checklist for avoiding creepy roulette rooms, protecting your anonymity, and finding calm text-only support when you can't sleep.",
  },
  {
    href: "/guides/late-night-loneliness",
    tag: "Late-Night Care",
    title: "Why 2 AM Loneliness Feels So Heavy (And What Actually Helps)",
    description:
      "Why overthinking spikes late at night and small, grounded steps—including putting thoughts into words—to feel a little lighter before morning.",
  },
  {
    href: "/guides/safe-omegle-alternative-for-venting",
    tag: "Alternative",
    title: "A Safe Alternative to Random Chat for Late-Night Venting",
    description:
      "Why gender-roulette chat clones fail people who want to vent, and how Talker, Mutual, and Listener roles protect your peace.",
  },
  {
    href: "/guides/talk-when-you-cant-sleep-at-2am",
    tag: "How It Helps",
    title: "Can't Sleep at 2 AM? How Intent-Based Peer Chat Works",
    description:
      "How NightLantern pairs sleepless night owls in seconds—or connects you with Hearth in 9 seconds when nobody else is awake.",
  },
];

export default function GuidesIndexPage() {
  return (
    <SubpageShell>
      <div className="space-y-8">
        <header className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Resources &amp; Guides
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[#f5f2eb] sm:text-4xl">
            Late-Night Conversation &amp; Peer Support Guides
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-stone-400">
            Honest guides on navigating sleepless nights, finding safe anonymous
            conversation, and knowing when to reach out for deeper support.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4">
          {GUIDES.map((guide) => (
            <Link
              key={guide.href}
              href={guide.href}
              className="group rounded-2xl border border-amber-200/10 bg-[#121116]/85 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400/40 hover:bg-[#17151c]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                  <BookOpen className="h-3.5 w-3.5" />
                  {guide.tag}
                </span>
                <ArrowRight className="h-4 w-4 text-stone-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
              </div>
              <h2 className="mt-2.5 text-lg font-semibold text-[#f5f2eb]">
                {guide.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
                {guide.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </SubpageShell>
  );
}
