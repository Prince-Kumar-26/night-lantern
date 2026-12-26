import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Ear, HeartHandshake, MessageCircleHeart } from "lucide-react";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title: "About NightLantern — Anonymous Peer Support Without Gender Roulette",
  description:
    "Why NightLantern was built: replacing 2-second gender-roulette chat sites with intent-based 1-on-1 conversations (Talker, Mutual, Listener) and Hearth.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About NightLantern — Peer Support Without Gender Roulette",
    description:
      "Why NightLantern was built: intent-based 1-on-1 conversations (Talker, Mutual, Listener) and Hearth.",
    url: "/about",
    type: "article",
  },
};

export default function AboutPage() {
  return (
    <SubpageShell>
      <article className="space-y-10">
        <header className="space-y-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            About NightLantern
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[#f5f2eb] sm:text-4xl">
            Built for the quiet hours when nobody else is awake.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-stone-400">
            NightLantern started from a simple late-night experience: lying awake
            at 2 AM feeling overwhelmed or lonely, wanting a real human to talk
            to, and realizing every free chat site was broken by paywalls or
            2-second &ldquo;M / F?&rdquo; skipping.
          </p>
        </header>

        <section className="rounded-3xl border border-amber-200/10 bg-[#121116]/85 p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            Why Intent Replaces Gender Filters
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-stone-400">
            Traditional random chat platforms center on gender and appearance,
            which turns vulnerable conversations into speed-dating roulette. On
            NightLantern, there are no gender filters, no profile photos, and no
            public feeds. Before every search, you simply pick what you need:
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-stone-800 bg-[#0c0b10] p-4">
              <MessageCircleHeart className="h-5 w-5 text-amber-400" />
              <h3 className="mt-2.5 text-sm font-semibold text-[#f5f2eb]">
                Talker
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">
                You have something heavy on your chest and need a calm,
                non-judgmental person to listen.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-800 bg-[#0c0b10] p-4">
              <HeartHandshake className="h-5 w-5 text-amber-300" />
              <h3 className="mt-2.5 text-sm font-semibold text-[#f5f2eb]">
                Mutual
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">
                You can&apos;t sleep and want genuine two-way company with
                someone in the same quiet hours.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-800 bg-[#0c0b10] p-4">
              <Ear className="h-5 w-5 text-amber-200" />
              <h3 className="mt-2.5 text-sm font-semibold text-[#f5f2eb]">
                Listener
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">
                You&apos;re feeling steady tonight and want to be there for
                someone who needs to be heard.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            Hearth: Never Left Talking to an Empty Screen
          </h2>
          <p className="text-sm leading-relaxed text-stone-400">
            Late at night, real human listeners aren&apos;t always awake at the
            exact second you open the site. NightLantern always searches for a
            real human first—and if nobody matches within 9 seconds,{" "}
            <strong className="text-[#f5f2eb]">Hearth</strong> (our transparent
            AI listener companion) steps in so you never feel ignored. Hearth is
            always clearly labeled with an info badge and a dismissible notice.
          </p>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-6">
          <div>
            <h2 className="text-base font-semibold text-[#f5f2eb]">
              Ready to try a quiet conversation?
            </h2>
            <p className="mt-1 text-xs text-stone-300">
              100% free, open-source, and anonymous—start in one click.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/guides"
              className="rounded-xl border border-stone-700 bg-[#0c0b10] px-4 py-2.5 text-xs font-medium text-stone-200 transition hover:border-amber-400/50"
            >
              Read Night Guides
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
            >
              Start Talking
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </article>
    </SubpageShell>
  );
}
