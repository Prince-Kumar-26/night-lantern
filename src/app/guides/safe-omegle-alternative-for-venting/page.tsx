import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title:
    "Safe Alternative to Random Chat for Late-Night Venting - NightLantern",
  description:
    "Why traditional random chat sites fail for late-night venting, and how intent-based 1-on-1 matching (Talker, Mutual, Listener) solves gender-roulette skipping.",
  alternates: { canonical: "/guides/safe-omegle-alternative-for-venting" },
  openGraph: {
    title: "Safe Alternative to Random Chat for Late-Night Venting",
    description:
      "How intent-based Talker/Mutual/Listener matching solves 2-second gender-roulette skipping.",
    url: "/guides/safe-omegle-alternative-for-venting",
    type: "article",
  },
};

export default function SafeAlternativeGuidePage() {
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
            A Safe Alternative to Random Chat for Late-Night Venting
          </h1>
          <p className="text-sm leading-relaxed text-stone-400">
            Many people search for an Omegle-style chat site when they just want
            to talk through a rough night—only to run into bots, camera flashes,
            and strangers skipping every two seconds.
          </p>
        </header>

        <section className="space-y-4 text-sm leading-relaxed text-stone-400">
          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            Why Traditional Random Chat Breaks Down
          </h2>
          <p>
            Random chat clones are built around shock value and gender hunting.
            Even if you type a mood tag, half the queue disconnects the moment
            they realize you aren&apos;t looking to flirt. When you&apos;re
            already exhausted at 2 AM, that constant rejection feels awful.
          </p>

          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            How NightLantern Fixes the Experience
          </h2>
          <ul className="space-y-2.5 pl-4">
            <li>
              <strong className="text-stone-200">
                Text-only and zero video pressure:
              </strong>{" "}
              No cameras, no profiles, and no invasive sign-up walls.
            </li>
            <li>
              <strong className="text-stone-200">
                Talker, Mutual, and Listener roles:
              </strong>{" "}
              People who join as a Listener explicitly opt in to hear someone
              out, while Talkers and Mutuals get paired around shared mood tags.
            </li>
            <li>
              <strong className="text-stone-200">
                Solicitation &amp; skip protection:
              </strong>{" "}
              <code>m or f</code> screening is blocked on the server, and repeated
              sub-30-second exits trigger a 20-second cooldown.
            </li>
          </ul>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-5">
          <p className="text-xs text-stone-200">
            Need to get something off your chest tonight? Join anonymously in 1
            click.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
          >
            Start Venting Safely
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </article>
    </SubpageShell>
  );
}
