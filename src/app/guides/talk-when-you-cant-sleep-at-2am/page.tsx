import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title: "Can't Sleep at 2 AM? How Intent-Based Peer Chat Works - NightLantern",
  description:
    "Stuck awake at 2 AM with racing thoughts? Learn how NightLantern pairs sleepless Talkers, Mutuals, and Listeners—or connects you with Hearth in 9 seconds.",
  alternates: { canonical: "/guides/talk-when-you-cant-sleep-at-2am" },
  openGraph: {
    title: "Can't Sleep at 2 AM? How Intent-Based Peer Chat Works",
    description:
      "How NightLantern pairs sleepless night owls—or connects you with Hearth in 9 seconds when nobody else is awake.",
    url: "/guides/talk-when-you-cant-sleep-at-2am",
    type: "article",
  },
};

export default function CantSleep2AmGuidePage() {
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
            Can&apos;t Sleep at 2 AM? How Intent-Based Peer Chat Works
          </h1>
          <p className="text-sm leading-relaxed text-stone-400">
            Lying awake staring at the ceiling while everyone else is asleep can
            feel isolating. Here is how NightLantern helps you get through a
            sleepless night calmly.
          </p>
        </header>

        <section className="space-y-4 text-sm leading-relaxed text-stone-400">
          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            Step 1: Pick What Fits Your Energy
          </h2>
          <p>
            You don&apos;t have to force small talk. Choose{" "}
            <strong className="text-stone-200">Talker</strong> if you want to
            vent, <strong className="text-stone-200">Mutual</strong> if you just
            want quiet company with another night owl, or{" "}
            <strong className="text-stone-200">Listener</strong> if helping
            someone else takes your mind off your own stress.
          </p>

          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            Step 2: Share a Short Opening Note
          </h2>
          <p>
            Select up to three mood tags like <em>Can&apos;t Sleep</em>,{" "}
            <em>Exam Stress</em>, or <em>Hostel / Away from Home</em>, plus an
            optional one-line note. Your partner sees that note immediately so
            neither of you has to guess how to start.
          </p>

          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            Step 3: Human Match First — Hearth in 9 Seconds
          </h2>
          <p>
            We always look for a real human match first. If nobody matching your
            role is online within 9 seconds,{" "}
            <strong className="text-stone-200">Hearth</strong> (our transparent
            AI listener companion) joins at a calm, unhurried pace so you are
            never left waiting alone.
          </p>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-5">
          <p className="text-xs text-stone-200">
            Awake right now? Start a quiet conversation in under 10 seconds.
          </p>
          <Link
            href="/?topic=cant-sleep"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
          >
            Match for &ldquo;Can&apos;t Sleep&rdquo;
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </article>
    </SubpageShell>
  );
}
