"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  Clock,
  HeartHandshake,
  Link2,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { CAMPUS_TOPIC_LINKS } from "@/lib/constants";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Pick your intent, not your gender",
    description:
      "Choose Talker, Mutual, or Listener based on what you need right now—and switch roles anytime before a new search.",
    icon: <Users className="h-4 w-4 text-amber-400" />,
  },
  {
    step: "02",
    title: "Match in seconds",
    description:
      "We look for a real human first. If no one is online within 9 seconds, Hearth (our transparent AI companion) steps in so you're never left alone.",
    icon: <Clock className="h-4 w-4 text-amber-300" />,
  },
  {
    step: "03",
    title: "Talk safely & leave freely",
    description:
      "Text-only 1-on-1 chats with anonymous handles, zero profiles, and built-in safety guardrails.",
    icon: <ShieldCheck className="h-4 w-4 text-amber-200" />,
  },
];

const FAQS = [
  {
    q: "Do I need an account?",
    a: "No. You can start chatting anonymously in one click. Optional sign-in is only for saving chats and Memory Notes.",
  },
  {
    q: "Who is Hearth?",
    a: "Hearth is our transparent AI listener companion that joins after 9 seconds when no human listener is awake yet.",
  },
  {
    q: "Are human conversations saved?",
    a: "No. 1-on-1 human chats are ephemeral and disappear as soon as you leave.",
  },
  {
    q: "What if someone is rude or inappropriate?",
    a: "Use the one-tap Report button to leave immediately and block re-matching, backed by automatic abuse and crisis guardrails.",
  },
];

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
};

export function LandingInfoSections() {
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const handleCopyTopicLink = (slug: string) => {
    const url = `${window.location.origin}/?topic=${encodeURIComponent(slug)}`;
    navigator.clipboard?.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="mx-auto mt-16 w-full max-w-6xl space-y-16 border-t border-stone-800/80 pt-14 pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />
      {/* 1. How It Works */}
      <section aria-labelledby="how-it-works-heading">
        <Reveal>
          <div className="mb-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400/90">
              Simple by design
            </span>
            <h2
              id="how-it-works-heading"
              className="mt-1.5 text-xl font-semibold text-[#f5f2eb] sm:text-2xl"
            >
              How NightLantern works
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {HOW_IT_WORKS.map((item, idx) => (
            <Reveal key={item.step} delayMs={idx * 80}>
              <div className="h-full rounded-2xl border border-amber-200/10 bg-[#121116]/80 p-5 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/25 hover:bg-[#17151c]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-800 bg-[#0c0b10]">
                    {item.icon}
                  </div>
                  <span className="text-xs font-semibold text-stone-500">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#f5f2eb]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
                  {item.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 2. About Us / Why We Built This */}
      <Reveal>
        <section
          aria-labelledby="about-us-heading"
          className="rounded-3xl border border-amber-200/10 bg-[#121116]/75 p-6 transition-colors duration-200 hover:border-amber-300/20 sm:p-8"
        >
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400/90">
                About us
              </span>
              <h2
                id="about-us-heading"
                className="mt-1.5 text-xl font-semibold text-[#f5f2eb] sm:text-2xl"
              >
                Built for the quiet hours
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-stone-400">
                NightLantern started from a simple late-night reality: being
                awake when you can&apos;t sleep, feeling lonely, and having
                nowhere free and genuine to talk without people skipping every 2
                seconds. We built a calm, text-first space centered on empathy
                instead of profiles or paywalls.
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-amber-300">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  Read our full story
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/safety"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  Safety &amp; crisis resources
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 lg:col-span-5">
              <div className="flex items-center gap-3 rounded-xl border border-stone-800/90 bg-[#0c0b10]/80 px-4 py-3 text-xs text-stone-300 transition-colors hover:border-amber-300/25">
                <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
                <span>100% free forever — no coins, subscriptions, or ads</span>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-stone-800/90 bg-[#0c0b10]/80 px-4 py-3 text-xs text-stone-300 transition-colors hover:border-amber-300/25">
                <HeartHandshake className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  No gender filters or profile browsing — intent only
                </span>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-stone-800/90 bg-[#0c0b10]/80 px-4 py-3 text-xs text-stone-300 transition-colors hover:border-amber-300/25">
                <Lock className="h-4 w-4 shrink-0 text-amber-200" />
                <span>Private by default — optional Memory only for Hearth</span>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Campus & Exam-Season Topic Links */}
      <section aria-labelledby="campus-topics-heading">
        <Reveal>
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400/90">
                Campus &amp; Late-Night Groups
              </span>
              <h2
                id="campus-topics-heading"
                className="mt-1 text-lg font-semibold text-[#f5f2eb] sm:text-xl"
              >
                Share a direct topic link with your group
              </h2>
            </div>
            <p className="text-xs text-stone-400">
              Pre-selects the topic when opened in college or hostel groups.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CAMPUS_TOPIC_LINKS.map((topic, idx) => {
            const isCopied = copiedSlug === topic.slug;
            return (
              <Reveal key={topic.slug} delayMs={idx * 60}>
                <button
                  type="button"
                  onClick={() => handleCopyTopicLink(topic.slug)}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border border-amber-200/10 bg-[#121116]/80 px-4 py-3 text-left text-xs font-medium text-stone-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400/50 hover:text-amber-200 active:scale-[0.98]"
                >
                  <span className="truncate">{topic.label}</span>
                  {isCopied ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-amber-300">
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </span>
                  ) : (
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                  )}
                </button>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 3. Quick Answers */}
      <section aria-labelledby="faq-heading">
        <Reveal>
          <div className="mb-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400/90">
              Quick answers
            </span>
            <h2
              id="faq-heading"
              className="mt-1.5 text-xl font-semibold text-[#f5f2eb] sm:text-2xl"
            >
              Good to know before you start
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FAQS.map((item, idx) => (
            <Reveal key={item.q} delayMs={idx * 70}>
              <div className="h-full rounded-2xl border border-amber-200/10 bg-[#121116]/75 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/25 hover:bg-[#17151c]">
                <h3 className="text-sm font-semibold text-[#f5f2eb]">
                  {item.q}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
                  {item.a}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delayMs={120}>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/10 bg-[#121116]/70 px-5 py-4 text-xs">
            <span className="text-stone-300">
              Helpful late-night reading &amp; comparisons:
            </span>
            <div className="flex flex-wrap gap-4 font-medium text-amber-300">
              <Link
                href="/guides/anonymous-chat-vs-peer-support"
                className="hover:underline"
              >
                Anonymous Chat vs. Peer Groups
              </Link>
              <Link
                href="/guides/how-to-choose-night-chat"
                className="hover:underline"
              >
                How to Choose a Safe Night Chat
              </Link>
              <Link
                href="/guides/late-night-loneliness"
                className="hover:underline"
              >
                Coping with 2 AM Loneliness
              </Link>
              <Link
                href="/guides/safe-omegle-alternative-for-venting"
                className="hover:underline"
              >
                Safe Random-Chat Alternative
              </Link>
              <Link
                href="/guides/talk-when-you-cant-sleep-at-2am"
                className="hover:underline"
              >
                2 AM Support Guide
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
