"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  Flag,
  HeartHandshake,
  Info,
  Lightbulb,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import {
  ICEBREAKERS,
  MAX_MESSAGE_LENGTH,
  generateHandleSuggestions,
} from "@/lib/constants";
import { LanternDimmer } from "@/components/LanternDimmer";
import type {
  ChatMessage,
  CrisisResource,
  HumanAvailablePayload,
  MatchPayload,
} from "@/lib/types";

interface ChatRoomProps {
  match: MatchPayload;
  messages: ChatMessage[];
  partnerTyping: boolean;
  partnerStatusText: string | null;
  partnerLeftReason: string | null;
  crisisResources: CrisisResource[] | null;
  safetyWarning: string | null;
  humanAvailable: HumanAvailablePayload | null;
  handoffNotice: string | null;
  onDismissCrisis: () => void;
  onSwitchToHuman: () => void;
  onDeclineHumanHandoff: () => void;
  onSendMessage: (text: string) => void;
  onTypingChange: (isTyping: boolean) => void;
  onRenameSelf: (newHandle: string) => void;
  onLeaveChat: () => void;
  onReportChat: (reason: string) => void;
}

const REPORT_REASONS = [
  "Harassment or abusive language",
  "Gender-hunting / inappropriate solicitation",
  "Spam or bot behavior",
];

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ChatRoom({
  match,
  messages,
  partnerTyping,
  partnerStatusText,
  partnerLeftReason,
  crisisResources,
  safetyWarning,
  humanAvailable,
  handoffNotice,
  onDismissCrisis,
  onSwitchToHuman,
  onDeclineHumanHandoff,
  onSendMessage,
  onTypingChange,
  onRenameSelf,
  onLeaveChat,
  onReportChat,
}: ChatRoomProps) {
  const [draft, setDraft] = useState("");
  const [icebreakerIndex, setIcebreakerIndex] = useState(0);
  const [showReportMenu, setShowReportMenu] = useState(false);
  const [showAiInfo, setShowAiInfo] = useState(false);
  const [showAiBanner, setShowAiBanner] = useState(Boolean(match.isAiCompanion));
  const [showNameMenu, setShowNameMenu] = useState(false);
  const [customName, setCustomName] = useState("");
  const [nameSuggestions, setNameSuggestions] = useState<string[]>(() =>
    generateHandleSuggestions(5),
  );
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, partnerTyping, partnerLeftReason]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (partnerLeftReason) return;

    onTypingChange(value.trim().length > 0);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      onTypingChange(false);
    }, 1500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || partnerLeftReason) return;

    onSendMessage(trimmed);
    setDraft("");
    onTypingChange(false);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleInsertIcebreaker = () => {
    const prompt = ICEBREAKERS[icebreakerIndex % ICEBREAKERS.length];
    setIcebreakerIndex((prev) => prev + 1);
    setDraft(prompt);
  };

  return (
    <div className="lantern-surface h-dvh-safe mx-auto flex w-full max-w-6xl overflow-hidden sm:h-[calc(100dvh-2.5rem)] sm:rounded-3xl sm:border sm:border-amber-200/10 sm:bg-[#121116]/90 sm:shadow-2xl sm:backdrop-blur-md">
      {/* Desktop Left Context Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col justify-between border-r border-stone-800/90 bg-[#0c0b10]/85 p-5 lg:flex">
        <div className="space-y-5">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Current Session
            </span>
            <div className="mt-2.5 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-700 bg-[#121116] text-amber-300">
                <UserRound className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#f5f2eb]">
                  {match.partnerHandle}
                </p>
                <span className="inline-block rounded-full border border-stone-700 bg-[#121116] px-2 py-0.5 text-[11px] capitalize text-amber-300">
                  {match.partnerRole}
                </span>
              </div>
            </div>
            <div className="relative mt-3">
              <button
                type="button"
                disabled={Boolean(partnerLeftReason)}
                onClick={() => setShowNameMenu((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200 disabled:opacity-50"
              >
                <span className="text-slate-400">Name:</span>
                <span className="font-medium text-slate-100">
                  {match.myHandle}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {showNameMenu && (
                <div className="absolute left-0 top-9 z-40 w-64 rounded-2xl border border-slate-700 bg-slate-900 p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-300">
                      Change display name
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setNameSuggestions(generateHandleSuggestions(5))
                      }
                      title="New suggestions"
                      className="text-slate-400 hover:text-amber-300"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    {nameSuggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          onRenameSelf(s);
                          setShowNameMenu(false);
                        }}
                        className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-300 transition hover:bg-slate-800 hover:text-amber-200"
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  <div className="mt-2.5 flex gap-1.5 border-t border-slate-800 pt-2.5">
                    <input
                      type="text"
                      maxLength={24}
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Custom name..."
                      className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={customName.trim().length < 2}
                      onClick={() => {
                        onRenameSelf(customName.trim());
                        setCustomName("");
                        setShowNameMenu(false);
                      }}
                      className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                    >
                      Set
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {match.sharedMoods.length > 0 && (
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Shared Moods
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {match.sharedMoods.map((mood) => (
                  <span
                    key={mood}
                    className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs text-amber-200"
                  >
                    {mood}
                  </span>
                ))}
              </div>
            </div>
          )}

          {match.partnerPrompt && (
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Their Note
              </span>
              <p className="mt-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs leading-relaxed text-slate-300">
                &ldquo;{match.partnerPrompt}&rdquo;
              </p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 font-medium text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Safe Space
          </div>
          <p className="mt-1 leading-relaxed">
            Be kind and patient. Messages are ephemeral and not saved after you
            leave.
          </p>
        </div>
      </aside>

      {/* Main Chat Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-stone-800/90 bg-[#121116]/95 px-3 py-3 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-700 bg-[#0c0b10] text-amber-300 lg:hidden">
              <UserRound className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm font-semibold text-[#f5f2eb]">
                  {match.partnerHandle}
                </h2>
                {match.isAiCompanion && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowAiInfo((prev) => !prev)}
                      aria-label="About Hearth AI Companion"
                      title="About Hearth"
                      className="flex h-5 w-5 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 text-amber-300 transition hover:bg-amber-500/25"
                    >
                      <Info className="h-3 w-3" />
                    </button>
                    {showAiInfo && (
                      <div className="absolute left-0 top-7 z-30 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-stone-700 bg-[#121116] p-3 text-xs leading-relaxed text-stone-300 shadow-xl">
                        <div className="mb-1 flex items-center justify-between font-semibold text-amber-300">
                          <span>About Hearth (AI Listener)</span>
                          <button
                            type="button"
                            onClick={() => setShowAiInfo(false)}
                            aria-label="Close info"
                            className="text-stone-400 hover:text-stone-200"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        NightLantern is still growing its community. Since no
                        human was available within the wait window, Hearth (an AI
                        companion) stepped in so you don&apos;t have to sit alone.
                      </div>
                    )}
                  </div>
                )}
                <span className="shrink-0 rounded-full border border-stone-700 bg-[#0c0b10] px-2 py-0.5 text-[11px] capitalize text-amber-300 lg:hidden">
                  {match.partnerRole}
                </span>
              </div>
              <p className="truncate text-xs text-stone-400">
                1-on-1 anonymous text chat
                {match.sharedMoods.length > 0
                  ? ` · ${match.sharedMoods.join(", ")}`
                  : ""}
              </p>
            </div>
          </div>

          {/* Center Room Light Dimmer */}
          <div className="hidden shrink-0 justify-center sm:flex">
            <LanternDimmer compact />
          </div>

          <div className="flex flex-1 shrink-0 items-center justify-end gap-2">
            {!partnerLeftReason && !match.isAiCompanion && (
              <button
                type="button"
                onClick={() => setShowReportMenu((prev) => !prev)}
                title="Report & Leave"
                aria-label="Report and leave conversation"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
              >
                <Flag className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Report</span>
              </button>
            )}

            <button
              type="button"
              onClick={onLeaveChat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">End Chat</span>
              <span className="sm:hidden">Leave</span>
            </button>
          </div>
        </header>

        {/* Mobile & Tablet Bar: Room Light Dimmer + Display Name Switcher */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-stone-800/70 bg-[#0c0b10]/70 px-3 py-1.5 lg:hidden">
          <div className="relative">
            <button
              type="button"
              disabled={Boolean(partnerLeftReason)}
              onClick={() => setShowNameMenu((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-800 bg-[#121116] px-2.5 py-1 text-[11px] text-stone-300 transition hover:border-amber-400/50 hover:text-amber-200 disabled:opacity-50"
            >
              <span className="text-stone-400">You:</span>
              <span className="max-w-[96px] truncate font-medium text-[#f5f2eb]">
                {match.myHandle}
              </span>
              <ChevronDown className="h-3 w-3 text-stone-400" />
            </button>

            {showNameMenu && (
              <div className="absolute left-0 top-8 z-40 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-stone-700 bg-[#121116] p-3 shadow-2xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-stone-300">
                    Change display name
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNameSuggestions(generateHandleSuggestions(5))
                    }
                    title="New suggestions"
                    className="text-stone-400 hover:text-amber-300"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-1">
                  {nameSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        onRenameSelf(s);
                        setShowNameMenu(false);
                      }}
                      className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-stone-300 transition hover:bg-stone-800 hover:text-amber-200"
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <div className="mt-2.5 flex gap-1.5 border-t border-stone-800 pt-2.5">
                  <input
                    type="text"
                    maxLength={24}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Custom name..."
                    className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-[#0c0b10] px-2.5 py-1 text-xs text-[#f5f2eb] placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={customName.trim().length < 2}
                    onClick={() => {
                      onRenameSelf(customName.trim());
                      setCustomName("");
                      setShowNameMenu(false);
                    }}
                    className="rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-semibold text-stone-950 hover:bg-amber-300 disabled:opacity-40"
                  >
                    Set
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="sm:hidden">
            <LanternDimmer compact />
          </div>
        </div>

        {/* One-Tap Report Confirmation Bar */}
        {showReportMenu && !partnerLeftReason && (
          <div className="shrink-0 border-b border-rose-500/30 bg-rose-950/40 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-rose-200">
                Report &amp; leave this conversation?
              </p>
              <button
                type="button"
                onClick={() => setShowReportMenu(false)}
                className="text-rose-300/70 hover:text-rose-200"
                aria-label="Cancel report"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {REPORT_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => {
                    setShowReportMenu(false);
                    onReportChat(reason);
                  }}
                  className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-xs text-rose-100 transition hover:bg-rose-500/25"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Hearth AI Companion Transparency Banner */}
        {match.isAiCompanion && showAiBanner && (
          <div className="shrink-0 border-b border-amber-500/25 bg-amber-950/25 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <p className="text-xs leading-relaxed text-amber-100/90">
                  <span className="font-semibold text-amber-200">
                    Transparent note:
                  </span>{" "}
                  No humans were free right now, so{" "}
                  <span className="font-semibold">Hearth</span> (our AI
                  listener companion) joined to keep you company. If someone real
                  comes online, we&apos;ll give you the option to switch.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAiBanner(false)}
                aria-label="Close Hearth notice"
                className="shrink-0 text-amber-300/70 hover:text-amber-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Early-Stage Cross-Role Bridge Notice */}
        {!match.isAiCompanion && match.isFlexibleMatch && (
          <div className="shrink-0 border-b border-amber-400/20 bg-amber-950/15 px-4 py-2 text-center text-[11px] text-amber-200/85">
            Early-stage open bridge: connected across roles so nobody sits
            alone tonight—feel free to share or listen together.
          </div>
        )}

        {/* Human Just Came Online Handoff Banner */}
        {match.isAiCompanion && humanAvailable && !partnerLeftReason && (
          <div className="shrink-0 border-b border-emerald-500/35 bg-emerald-950/35 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-emerald-100">
                <span className="font-semibold text-emerald-300">
                  Someone real just came online
                </span>{" "}
                (looking as{" "}
                <span className="capitalize font-medium">
                  {humanAvailable.candidateRole}
                </span>
                {humanAvailable.sharedMoods.length > 0
                  ? ` · shares ${humanAvailable.sharedMoods.join(", ")}`
                  : ""}
                ). Want to switch from Hearth to a live human chat?
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSwitchToHuman}
                  className="rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-stone-950 transition hover:bg-emerald-300"
                >
                  Switch to Human
                </button>
                <button
                  type="button"
                  onClick={onDeclineHumanHandoff}
                  className="rounded-xl border border-stone-700 bg-[#0c0b10] px-3 py-1.5 text-xs text-stone-300 transition hover:border-stone-600 hover:text-stone-100"
                >
                  Stay with Hearth
                </button>
              </div>
            </div>
          </div>
        )}

        {handoffNotice && (
          <div className="shrink-0 border-b border-stone-800 bg-[#121116] px-4 py-2 text-center text-xs text-amber-200/90">
            {handoffNotice}
          </div>
        )}

        {/* Crisis Support Banner */}
        {crisisResources && (
          <div className="shrink-0 border-b border-emerald-500/30 bg-emerald-950/40 px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div className="text-xs text-emerald-100">
                  <p className="font-semibold">
                    You don&apos;t have to carry this alone. Free, confidential
                    support is available right now:
                  </p>
                  <ul className="mt-1.5 space-y-1 text-emerald-200/90">
                    {crisisResources.map((item) => (
                      <li key={item.name}>
                        <span className="font-medium">{item.region}:</span>{" "}
                        {item.name} — {item.contact}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissCrisis}
                aria-label="Dismiss support resources"
                className="text-emerald-300/70 hover:text-emerald-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Mobile Partner Context Note */}
        {match.partnerPrompt && (
          <div className="shrink-0 border-b border-slate-800/70 bg-slate-950/50 px-4 py-2.5 text-xs text-slate-300 lg:hidden">
            <span className="font-medium text-amber-300/90">
              {match.partnerHandle}&apos;s note:{" "}
            </span>
            <span className="text-slate-300">
              &ldquo;{match.partnerPrompt}&rdquo;
            </span>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="mx-auto max-w-md rounded-xl border border-stone-800/80 bg-[#0c0b10]/70 px-3.5 py-2 text-center text-xs text-stone-400">
            You&apos;re connected. Take your time—there&apos;s no rush.
          </div>

          {messages.map((msg) => {
            if (msg.isSystem) {
              return (
                <div
                  key={msg.id}
                  className="mx-auto max-w-md py-1 text-center text-xs text-stone-500"
                >
                  {msg.text}
                </div>
              );
            }

            const isMe = msg.senderHandle === match.myHandle;
            return (
              <div
                key={msg.id}
                className={`animate-message-in flex flex-col ${
                  isMe ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[70%] ${
                    isMe
                      ? "rounded-br-sm border border-amber-400/30 bg-amber-500/18 text-amber-50"
                      : "rounded-bl-sm border border-stone-800 bg-[#1a1820] text-[#f5f2eb]"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                </div>
                <span className="mt-1 px-1 text-[10px] text-stone-500">
                  {isMe ? "You" : msg.senderHandle} · {formatTime(msg.timestamp)}
                </span>
              </div>
            );
          })}

          {partnerStatusText && !partnerTyping && !partnerLeftReason && (
            <div className="flex items-center gap-2 text-xs italic text-amber-200/80">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              {partnerStatusText}
            </div>
          )}

          {partnerTyping && !partnerLeftReason && (
            <div className="flex items-center gap-2 text-xs text-stone-400">
              <span className="inline-flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-400/80 [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-400/80 [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-400/80" />
              </span>
              {match.partnerHandle} is typing...
            </div>
          )}

          {safetyWarning && (
            <div className="mx-auto max-w-md rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-center text-xs text-rose-200">
              {safetyWarning}
            </div>
          )}

          {partnerLeftReason && (
            <div className="mx-auto mt-2 flex max-w-md flex-col items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
              <p className="text-xs text-amber-200">{partnerLeftReason}</p>
              <button
                type="button"
                onClick={onLeaveChat}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                Find Someone New (Switch Role)
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSubmit}
          className="shrink-0 border-t border-stone-800/90 bg-[#121116]/95 px-3 py-3 sm:px-5"
        >
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={Boolean(partnerLeftReason)}
              onClick={handleInsertIcebreaker}
              title="Suggest an icebreaker"
              aria-label="Suggest an icebreaker"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-700 bg-[#0c0b10] text-amber-300 transition hover:border-amber-400/50 hover:bg-[#1a1820] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Lightbulb className="h-4 w-4" />
            </button>

            <input
              type="text"
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={Boolean(partnerLeftReason)}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              placeholder={
                partnerLeftReason
                  ? "Conversation ended"
                  : "Write a message..."
              }
              className="h-11 min-w-0 flex-1 rounded-xl border border-stone-800 bg-[#0c0b10] px-4 text-sm text-[#f5f2eb] placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={!draft.trim() || Boolean(partnerLeftReason)}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-stone-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
