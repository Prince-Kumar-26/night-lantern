import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title:
    "Why 2 AM Loneliness Feels So Heavy (And What Actually Helps) — NightLantern",
  description:
    "Why overthinking and isolation spike late at night when you can't sleep, and simple, grounded ways to feel lighter before morning.",
  alternates: { canonical: "/guides/late-night-loneliness" },
  openGraph: {
    title: "Why 2 AM Loneliness Feels So Heavy (And What Actually Helps)",
    description:
      "Why overthinking spikes at 2 AM and small grounded ways to feel lighter before morning.",
    url: "/guides/late-night-loneliness",
    type: "article",
  },
};

export default function LateNightLonelinessPage() {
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
            Why 2 AM Loneliness Feels So Heavy (And What Actually Helps)
          </h1>
          <p className="text-sm leading-relaxed text-stone-400">
            Problems that feel manageable at 2 PM can feel overwhelming at 2 AM.
            If you&apos;re awake in a quiet room right now, nothing is wrong
            with you—your brain is just tired and unanchored.
          </p>
        </header>

        <section className="space-y-4 text-sm leading-relaxed text-stone-400">
          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            Why Nighttime Amplifies Overthinking
          </h2>
          <p>
            During the day, errands, sunlight, and background noise naturally
            interrupt rumination. Late at night—especially in hostels, solo
            apartments, or during exam season—every external distraction shuts
            off while fatigue lowers emotional regulation.
          </p>

          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            Three Small Things That Help Tonight
          </h2>
          <ul className="space-y-2.5 pl-4">
            <li>
              <strong className="text-stone-200">
                1. Dim harsh blue light:
              </strong>{" "}
              Bright white screens signal daytime to your eyes and worsen
              restlessness. Even on NightLantern, sliding the top{" "}
              <strong className="text-amber-300">Lantern Dimmer</strong> down
              reduces eye strain.
            </li>
            <li>
              <strong className="text-stone-200">
                2. Put the racing thought into words:
              </strong>{" "}
              Keeping worries inside your head lets them loop endlessly. Typing
              them out—either to a calm listener or just to get them off your
              chest—shrinks their intensity.
            </li>
            <li>
              <strong className="text-stone-200">
                3. Don&apos;t try to solve your whole life before sunrise:
              </strong>{" "}
              Your only job at 2 AM is getting through tonight gently. Big
              decisions look clearer after rest.
            </li>
          </ul>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-5">
          <p className="text-xs text-stone-200">
            Need quiet company right now? Match with a Listener, Mutual, or
            Hearth.
          </p>
          <div className="flex gap-2.5">
            <Link
              href="/?topic=cant-sleep"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
            >
              Start &ldquo;Can&apos;t Sleep&rdquo; Chat
              <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </article>
    </SubpageShell>
  );
}
