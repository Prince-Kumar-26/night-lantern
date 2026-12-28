import type { Metadata } from "next";
import Link from "next/link";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title: "Terms of Use & Peer-Support Disclaimer - NightLantern",
  description:
    "NightLantern terms of use, community rules, and important disclaimer: peer support and Hearth AI are not medical or emergency crisis services.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: "Terms of Use & Disclaimer - NightLantern",
    description:
      "Community rules and peer-support disclaimer for NightLantern.",
    url: "/terms",
    type: "article",
  },
};

export default function TermsPage() {
  return (
    <SubpageShell>
      <article className="space-y-8">
        <header className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Terms &amp; Disclaimer
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[#f5f2eb] sm:text-4xl">
            Terms of Use &amp; Disclaimer
          </h1>
          <p className="text-xs text-stone-400">
            Last updated: December 28, 2026
          </p>
        </header>

        <section className="space-y-5 text-sm leading-relaxed text-stone-400">
          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              1. Peer Support, Not Medical or Clinical Advice
            </h2>
            <p className="mt-1.5">
              NightLantern is an anonymous peer-to-peer conversation platform
              (with an optional AI companion, Hearth). Nothing on NightLantern
              constitutes medical advice, mental-health diagnosis, clinical
              therapy, or emergency intervention. If you are in immediate danger
              or crisis, contact local emergency services or a free 24/7
              helpline listed on our{" "}
              <Link href="/safety" className="text-amber-300 underline">
                Safety &amp; Helplines
              </Link>{" "}
              page.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              2. Community Conduct
            </h2>
            <p className="mt-1.5">
              By using NightLantern, you agree to treat others with basic
              respect. Harassment, hate speech, threats, illegal activity,
              explicit sexual content, or gender-hunting solicitation are
              strictly prohibited and may result in automated blocks or session
              termination.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              3. Age &amp; Responsibility
            </h2>
            <p className="mt-1.5">
              NightLantern is intended for users aged 18 and older (or the age
              of digital consent in your jurisdiction). Because conversations are
              with anonymous peers, please exercise good judgment and never
              share sensitive personal information.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              4. Free, Open-Source Availability
            </h2>
            <p className="mt-1.5">
              NightLantern is provided &ldquo;as is&rdquo; at zero cost under
              the MIT License. We do not guarantee uninterrupted uptime or human
              listener availability at every hour.
            </p>
          </div>
        </section>

        <div className="flex flex-wrap gap-3 pt-2 text-xs">
          <Link
            href="/privacy"
            className="rounded-xl border border-stone-800 bg-[#121116] px-4 py-2.5 font-medium text-stone-300 transition hover:border-amber-400/50"
          >
            Read Privacy Policy
          </Link>
          <Link
            href="/safety"
            className="rounded-xl border border-stone-800 bg-[#121116] px-4 py-2.5 font-medium text-stone-300 transition hover:border-amber-400/50"
          >
            Safety &amp; Helplines
          </Link>
          <Link
            href="/"
            className="rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-stone-950 transition hover:bg-amber-300"
          >
            Back to Home
          </Link>
        </div>
      </article>
    </SubpageShell>
  );
}
