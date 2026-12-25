"use client";

import { useEffect, useState } from "react";
import {
  Ear,
  HeartHandshake,
  MessageCircleHeart,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  MAX_MOOD_SELECTION,
  MAX_PROMPT_LENGTH,
  MOOD_TAGS,
  ROLE_OPTIONS,
} from "@/lib/constants";
import type { IntentRole } from "@/lib/types";

interface RoleOnboardingProps {
  connected: boolean;
  selectedRole: IntentRole;
  selectedMoods: string[];
  promptAnswer: string;
  cooldownSeconds: number;
  safetyNotice: string | null;
  onSelectRole: (role: IntentRole) => void;
  onToggleMood: (mood: string) => void;
  onChangePrompt: (value: string) => void;
  onStartSearch: () => void;
  onOpenDisclaimer: () => void;
}

const ROLE_ICONS: Record<IntentRole, React.ReactNode> = {
  talker: <MessageCircleHeart className="h-5 w-5" />,
  mutual: <HeartHandshake className="h-5 w-5" />,
  listener: <Ear className="h-5 w-5" />,
};

const ROLE_ACTIVE_STYLE =
  "border-amber-400/70 bg-amber-500/12 text-amber-100 shadow-md shadow-amber-500/10";

const HERO_HEADLINE = "A quiet place to talk when you can't sleep.";

export function RoleOnboarding({
  connected,
  selectedRole,
  selectedMoods,
  promptAnswer,
  cooldownSeconds,
  safetyNotice,
  onSelectRole,
  onToggleMood,
  onChangePrompt,
  onStartSearch,
  onOpenDisclaimer,
}: RoleOnboardingProps) {
  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.id === selectedRole);
  const [typedLength, setTypedLength] = useState(HERO_HEADLINE.length);

  useEffect(() => {
    setTypedLength(0);
    let current = 0;
    const timer = setInterval(() => {
      current += 1;
      setTypedLength(current);
      if (current >= HERO_HEADLINE.length) {
        clearInterval(timer);
      }
    }, 38);
    return () => clearInterval(timer);
  }, []);

  const displayedHeadline = HERO_HEADLINE.slice(0, typedLength);
  const isTypingHeadline = typedLength < HERO_HEADLINE.length;

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
      {/* Left Column: Calm Editorial Intro */}
      <div className="flex flex-col items-start text-left lg:col-span-5 lg:self-start lg:pt-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-stone-800 bg-[#121116]/90 px-3 py-1 text-xs font-medium text-stone-300">
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "bg-amber-400" : "bg-amber-500/50 animate-pulse"
            }`}
          />
          {connected ? "Online · Ready to connect" : "Connecting..."}
        </div>

        <h1 className="mt-4 min-h-[3.5rem] text-3xl font-bold tracking-tight text-[#f5f2eb] sm:min-h-[5.5rem] sm:text-4xl lg:min-h-[10.5rem] lg:text-5xl lg:leading-[1.12]">
          {displayedHeadline}
          {isTypingHeadline && (
            <span
              className="ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-1 animate-pulse bg-amber-400"
              aria-hidden="true"
            />
          )}
        </h1>

        <p className="mt-4 max-w-lg text-base leading-relaxed text-stone-400">
          No profiles, no gender filters, and no 2-second skipping. Pick what
          you need right now and connect 1-on-1 with someone who actually wants
          to be here.
        </p>

        <div className="mt-8 hidden space-y-4 lg:block">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-800 bg-[#121116] text-amber-400">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-200">
                Matched by intent, not demographics
              </p>
              <p className="text-xs leading-relaxed text-stone-400">
                Choose Talker, Mutual, or Listener—switch anytime before a new
                search.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-800 bg-[#121116] text-amber-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-200">
                100% free, anonymous &amp; text-first
              </p>
              <p className="text-xs leading-relaxed text-stone-400">
                No sign-ups or paywalls. Ephemeral chats with built-in safety
                guardrails.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Interactive Matching Card */}
      <section className="lantern-surface w-full rounded-3xl border border-amber-200/10 bg-[#121116]/90 p-5 shadow-2xl backdrop-blur-md sm:p-7 lg:col-span-7">
        {/* Step 1: Role Selection */}
        <div>
          <div className="mb-3.5 flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#f5f2eb]">
              1. Choose your role
            </h2>
            <span className="text-xs text-stone-400">Switchable anytime</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {ROLE_OPTIONS.map((role) => {
              const isSelected = role.id === selectedRole;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => onSelectRole(role.id)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 active:scale-[0.98] ${
                    isSelected
                      ? ROLE_ACTIVE_STYLE
                      : "border-stone-800 bg-[#0c0b10]/80 text-stone-300 hover:-translate-y-0.5 hover:border-amber-300/30 hover:bg-[#17151c]"
                  }`}
                >
                  <div className="mb-2.5 flex w-full items-center justify-between">
                    <span className="text-amber-300/90">
                      {ROLE_ICONS[role.id]}
                    </span>
                    <span className="rounded-full bg-[#09090b]/60 px-2 py-0.5 text-[10px] font-medium opacity-80">
                      {role.matchHint}
                    </span>
                  </div>
                  <div className="text-base font-semibold">{role.title}</div>
                  <div className="mt-0.5 text-xs font-medium opacity-85">
                    {role.subtitle}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed opacity-70">
                    {role.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Mood / Topic Tags */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#f5f2eb]">
              2. What&apos;s on your mind?{" "}
              <span className="font-normal text-stone-400">(optional)</span>
            </h2>
            <span className="text-xs text-stone-400">
              {selectedMoods.length}/{MAX_MOOD_SELECTION} selected
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {MOOD_TAGS.map((mood) => {
              const active = selectedMoods.includes(mood);
              const disabled =
                !active && selectedMoods.length >= MAX_MOOD_SELECTION;

              return (
                <button
                  key={mood}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleMood(mood)}
                  aria-pressed={active}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-150 active:scale-95 ${
                    active
                      ? "border-amber-400/70 bg-amber-500/15 text-amber-200"
                      : disabled
                        ? "cursor-not-allowed border-stone-800/60 bg-[#0c0b10]/40 text-stone-600"
                        : "border-stone-800 bg-[#0c0b10]/70 text-stone-300 hover:border-amber-300/30 hover:text-stone-100"
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Optional Context Prompt */}
        <div className="mt-6">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <label
              htmlFor="context-prompt"
              className="text-sm font-semibold text-[#f5f2eb]"
            >
              3. Leave a short note for your match{" "}
              <span className="font-normal text-stone-400">(optional)</span>
            </label>
            <span className="text-xs text-stone-400">
              {promptAnswer.length}/{MAX_PROMPT_LENGTH}
            </span>
          </div>
          <input
            id="context-prompt"
            type="text"
            maxLength={MAX_PROMPT_LENGTH}
            value={promptAnswer}
            onChange={(e) => onChangePrompt(e.target.value)}
            placeholder="e.g., Can't sleep, mind keeps racing about tomorrow..."
            className="w-full rounded-xl border border-stone-800 bg-[#0c0b10]/90 px-4 py-3 text-sm text-[#f5f2eb] placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none"
          />
        </div>

        {/* Cooldown / Safety Notice */}
        {cooldownSeconds > 0 && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            Let&apos;s slow down a bit—please wait{" "}
            <span className="font-semibold">{cooldownSeconds}s</span> before
            starting a new search.
          </div>
        )}

        {safetyNotice && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            {safetyNotice}
          </div>
        )}

        {/* Start Search CTA */}
        <div className="mt-6">
          <button
            type="button"
            disabled={!connected || cooldownSeconds > 0}
            onClick={onStartSearch}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-sm font-semibold text-stone-950 shadow-lg shadow-amber-500/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-300 hover:shadow-amber-400/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
          >
            <Sparkles className="h-4 w-4" />
            {cooldownSeconds > 0
              ? `Wait ${cooldownSeconds}s before searching`
              : `Find a Match as ${activeRoleMeta?.title}`}
          </button>
          <p className="mt-2.5 text-center text-[11px] text-stone-500">
            Peer support, not medical therapy ·{" "}
            <button
              type="button"
              onClick={onOpenDisclaimer}
              className="underline decoration-stone-700 underline-offset-2 transition hover:text-amber-300"
            >
              Safety, Privacy &amp; Disclaimer
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
