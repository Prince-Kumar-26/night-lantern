import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title:
    "Anonymous Chat vs. Peer Support Groups for Late-Night Talk - NightLantern",
  description:
    "Compare traditional random chat sites, group peer support forums, and intent-based 1-on-1 night chat so you can pick the right space at 2 AM.",
  alternates: { canonical: "/guides/anonymous-chat-vs-peer-support" },
  openGraph: {
    title: "Anonymous Chat vs. Peer Support Groups for Late-Night Talk",
    description:
      "Compare random chat roulette, peer support forums, and intent-based 1-on-1 night chat.",
    url: "/guides/anonymous-chat-vs-peer-support",
    type: "article",
  },
};

export default function ComparisonGuidePage() {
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
            Anonymous Chat vs. Peer Support Groups for Late-Night Talk
          </h1>
          <p className="text-sm leading-relaxed text-stone-400">
            When you&apos;re awake at 2 AM and just need someone to talk to,
            picking the wrong platform can make you feel worse. Here is how the
            three main options compare.
          </p>
        </header>

        <div className="overflow-x-auto rounded-2xl border border-amber-200/10 bg-[#121116]/85">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-800 bg-[#0c0b10] text-stone-300">
              <tr>
                <th className="p-4 font-semibold">Feature</th>
                <th className="p-4 font-semibold">Random Chat Roulette</th>
                <th className="p-4 font-semibold">Peer Support Forums</th>
                <th className="p-4 font-semibold text-amber-300">
                  NightLantern (Intent 1-on-1)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/80 text-stone-400">
              <tr>
                <td className="p-4 font-medium text-stone-200">
                  Matching Basis
                </td>
                <td className="p-4">Random or M/F gender filters</td>
                <td className="p-4">Public threads &amp; group boards</td>
                <td className="p-4 text-stone-200">
                  Talker, Mutual, or Listener + Moods
                </td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-stone-200">
                  2 AM Responsiveness
                </td>
                <td className="p-4">Fast, but 2-second skipping</td>
                <td className="p-4">Slow (wait hours for replies)</td>
                <td className="p-4 text-stone-200">
                  Live human match + 9s Hearth fallback
                </td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-stone-200">
                  Privacy &amp; Sign-Up
                </td>
                <td className="p-4">Low moderation</td>
                <td className="p-4">Account &amp; public post history</td>
                <td className="p-4 text-stone-200">
                  1-click anonymous; ephemeral human chats
                </td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-stone-200">Cost</td>
                <td className="p-4">Often upsells gender filters</td>
                <td className="p-4">Free or subscription tiers</td>
                <td className="p-4 text-stone-200">100% free, no ads</td>
              </tr>
            </tbody>
          </table>
        </div>

        <section className="space-y-4 text-sm leading-relaxed text-stone-300">
          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            1. Why Random Chat Roulette Fails Night Owls
          </h2>
          <p className="text-stone-400">
            Classic random chat sites advertise anonymity, yet immediately ask
            &ldquo;M or F?&rdquo;. That single incentive floods the queue with
            people skipping every few seconds unless they find a dating match.
            If you&apos;re feeling down or stressed about exams, being skipped
            ten times in a minute amplifies loneliness.
          </p>

          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            2. Where Peer Support Forums Shine (And Fall Short)
          </h2>
          <p className="text-stone-400">
            Moderated communities like Reddit threads or peer support boards are
            wonderful for long-form advice and reading shared experiences.
            However, at 2:30 AM when your thoughts are racing, writing a public
            post and waiting hours for a comment doesn&apos;t always scratch the
            itch of real-time human company.
          </p>

          <h2 className="text-xl font-semibold text-[#f5f2eb]">
            3. Why Intent-Based 1-on-1 Chat Works Better
          </h2>
          <p className="text-stone-400">
            Matching by emotional intent—letting a{" "}
            <strong className="text-stone-200">Talker</strong> meet a{" "}
            <strong className="text-stone-200">Listener</strong>, or two{" "}
            <strong className="text-stone-200">Mutual</strong> night owls share
            company—aligns expectations before the first word is sent. And if
            nobody is awake at that exact minute,{" "}
            <strong className="text-stone-200">Hearth</strong> transparently
            keeps you company so the room never goes cold.
          </p>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-5">
          <p className="text-xs text-stone-200">
            Want to talk right now? Pick Talker, Mutual, or Listener in one
            click.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
          >
            Open NightLantern
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </article>
    </SubpageShell>
  );
}
