import type { Metadata } from "next";
import Link from "next/link";
import { SubpageShell } from "@/components/SubpageShell";

export const metadata: Metadata = {
  title: "Privacy Policy - NightLantern",
  description:
    "How NightLantern handles your privacy: ephemeral 1-on-1 human chats, anonymous handles, optional account storage, and private Hearth Memory Notes.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy - NightLantern",
    description:
      "Ephemeral 1-on-1 human chats, zero ads, and optional user-controlled Hearth Memory Notes.",
    url: "/privacy",
    type: "article",
  },
};

export default function PrivacyPage() {
  return (
    <SubpageShell>
      <article className="space-y-8">
        <header className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Privacy Policy
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[#f5f2eb] sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-xs text-stone-400">
            Last updated: December 28, 2026
          </p>
        </header>

        <section className="space-y-5 text-sm leading-relaxed text-stone-400">
          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              1. Anonymous by Default
            </h2>
            <p className="mt-1.5">
              You do not need an account, email address, phone number, or real
              name to use NightLantern. Each anonymous session receives a
              temporary pseudonym (such as <code>QuietOwl-42</code>).
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              2. Human-to-Human Chats Are Ephemeral
            </h2>
            <p className="mt-1.5">
              Messages exchanged in 1-on-1 human conversations are relayed in
              real time and are not stored in our database after the chat ends.
              If a user submits a safety report, only an anonymized report event
              (room ID, reason, and duration) is logged for abuse prevention.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              3. Optional Accounts &amp; Hearth Memory Notes
            </h2>
            <p className="mt-1.5">
              If you optionally create an account (username and salted-hashed
              password) to save conversations with <strong>Hearth</strong>, we
              store your saved Hearth transcripts and a short personal{" "}
              <strong>Memory Summary</strong> so Hearth can remember context
              across sessions. You can view, edit, or clear your Memory Summary
              anytime from the <strong>Memory &amp; History</strong> drawer. Your
              Memory Summary is never shared with other human users.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              4. Third-Party AI Processing (Hearth)
            </h2>
            <p className="mt-1.5">
              When no human listener is available within 9 seconds and you chat
              with Hearth, your recent messages in that Hearth session may be
              sent to our configured AI inference provider (such as Groq or
              Google Gemini) solely to generate Hearth&apos;s reply. Please avoid
              sharing sensitive personal identifiers (full name, address, or
              financial details) in any chat.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#f5f2eb]">
              5. Cookies &amp; Local Preferences
            </h2>
            <p className="mt-1.5">
              We use a single essential <code>HttpOnly</code> session cookie (
              <code>nl_session</code>) only when you sign in, plus browser{" "}
              <code>localStorage</code> to remember your Lantern Dimmer
              brightness setting. We do not run third-party ad trackers.
            </p>
          </div>
        </section>

        <div className="flex flex-wrap gap-3 pt-2 text-xs">
          <Link
            href="/terms"
            className="rounded-xl border border-stone-800 bg-[#121116] px-4 py-2.5 font-medium text-stone-300 transition hover:border-amber-400/50"
          >
            Read Terms of Use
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
