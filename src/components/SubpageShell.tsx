import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SubpageShellProps {
  children: React.ReactNode;
}

export function SubpageShell({ children }: SubpageShellProps) {
  return (
    <div className="min-h-dvh-safe flex w-full flex-col justify-between px-4 py-5 sm:px-8 sm:py-8">
      <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 border-b border-stone-800/80 pb-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 transition hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-base">
            🏮
          </span>
          <span className="text-base font-semibold tracking-tight text-[#f5f2eb]">
            NightLantern
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex flex-wrap items-center gap-4 text-xs font-medium text-stone-300 sm:gap-6"
        >
          <Link href="/about" className="transition hover:text-amber-300">
            About
          </Link>
          <Link href="/guides" className="transition hover:text-amber-300">
            Guides
          </Link>
          <Link href="/safety" className="transition hover:text-amber-300">
            Safety &amp; Privacy
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
          >
            Start Talking
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </header>

      <main className="mx-auto my-10 w-full max-w-4xl flex-1">{children}</main>

      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 border-t border-stone-800/80 pt-5 text-xs text-stone-500">
        <span>NightLantern · 100% Free Anonymous Late-Night Peer Support</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/" className="transition hover:text-amber-300">
            Home
          </Link>
          <Link href="/about" className="transition hover:text-amber-300">
            About
          </Link>
          <Link href="/guides" className="transition hover:text-amber-300">
            Guides
          </Link>
          <Link href="/safety" className="transition hover:text-amber-300">
            Safety &amp; Helplines
          </Link>
          <Link href="/privacy" className="transition hover:text-amber-300">
            Privacy
          </Link>
          <Link href="/terms" className="transition hover:text-amber-300">
            Terms
          </Link>
        </div>
      </footer>
    </div>
  );
}
