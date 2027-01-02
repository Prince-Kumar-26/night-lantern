"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { io, Socket } from "socket.io-client";
import {
  ArrowLeft,
  BookmarkCheck,
  Brain,
  Loader2,
  LogIn,
  LogOut,
  X,
} from "lucide-react";
import { AuthModal } from "@/components/AuthModal";
import { ChatRoom } from "@/components/ChatRoom";
import { FeedbackModal, PostChatFeedbackCard } from "@/components/FeedbackModal";
import { LandingInfoSections } from "@/components/LandingInfoSections";
import { LanternCardModal } from "@/components/LanternCardModal";
import { LanternDimmer } from "@/components/LanternDimmer";
import { MemoryDrawer } from "@/components/MemoryDrawer";
import { RoleOnboarding } from "@/components/RoleOnboarding";
import { SafetyDisclaimerModal } from "@/components/SafetyDisclaimerModal";
import {
  CAMPUS_TOPIC_LINKS,
  MAX_MOOD_SELECTION,
  MOOD_TAGS,
  ROLE_OPTIONS,
} from "@/lib/constants";
import type {
  AuthUser,
  ChatMessage,
  CrisisResource,
  HumanAvailablePayload,
  IntentRole,
  MatchPayload,
} from "@/lib/types";

type AppView =
  | "onboarding"
  | "searching"
  | "matched"
  | "save_prompt"
  | "post_chat";

export default function HomePage() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [view, setView] = useState<AppView>("onboarding");
  const [selectedRole, setSelectedRole] = useState<IntentRole>("mutual");
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
  const [promptAnswer, setPromptAnswer] = useState("");
  const [queueInfo, setQueueInfo] = useState<{
    position: number;
    waitingCount: number;
    phaseText?: string;
  } | null>(null);
  const [match, setMatch] = useState<MatchPayload | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [partnerStatusText, setPartnerStatusText] = useState<string | null>(
    null,
  );
  const [partnerLeftReason, setPartnerLeftReason] = useState<string | null>(
    null,
  );
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [safetyNotice, setSafetyNotice] = useState<string | null>(null);
  const [crisisResources, setCrisisResources] = useState<
    CrisisResource[] | null
  >(null);
  const [humanAvailable, setHumanAvailable] =
    useState<HumanAvailablePayload | null>(null);
  const [handoffNotice, setHandoffNotice] = useState<string | null>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showMemoryDrawer, setShowMemoryDrawer] = useState(false);
  const [showLanternCard, setShowLanternCard] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [savePromptRoomId, setSavePromptRoomId] = useState<string | null>(null);
  const [showFloatingDimmer, setShowFloatingDimmer] = useState(false);
  const floatingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoveringFloatingDimmerRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const topicParam = params.get("topic")?.toLowerCase();
    const moodParam = params.get("mood");

    if (topicParam) {
      const matchedTopic = CAMPUS_TOPIC_LINKS.find(
        (t) => t.slug === topicParam,
      );
      if (matchedTopic) {
        setSelectedMoods([matchedTopic.mood]);
      }
    } else if (moodParam) {
      const matchedMood = MOOD_TAGS.find(
        (m) => m.toLowerCase() === moodParam.toLowerCase(),
      );
      if (matchedMood) {
        setSelectedMoods([matchedMood]);
      }
    }

    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data: { user?: AuthUser | null }) => {
        setUser(data.user ?? null);
      })
      .catch(() => {});

    if (!sessionStorage.getItem("nl_visited")) {
      sessionStorage.setItem("nl_visited", "1");
      void fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType: "landing_view" }),
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (view !== "onboarding") {
      setShowFloatingDimmer(false);
      return;
    }

    const scheduleHide = () => {
      if (floatingTimerRef.current) {
        clearTimeout(floatingTimerRef.current);
      }
      floatingTimerRef.current = setTimeout(() => {
        if (!hoveringFloatingDimmerRef.current) {
          setShowFloatingDimmer(false);
        }
      }, 5000);
    };

    const handleScroll = () => {
      if (window.scrollY > 80) {
        setShowFloatingDimmer(true);
        scheduleHide();
      } else {
        if (floatingTimerRef.current) {
          clearTimeout(floatingTimerRef.current);
        }
        setShowFloatingDimmer(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (floatingTimerRef.current) {
        clearTimeout(floatingTimerRef.current);
      }
    };
  }, [view]);

  useEffect(() => {
    const socket: Socket = io({
      path: "/socket.io",
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => {
      setConnected(false);
      setView("onboarding");
      setMatch(null);
      setMessages([]);
      setPartnerTyping(false);
      setQueueInfo(null);
      setCrisisResources(null);
      setHumanAvailable(null);
      setHandoffNotice(null);
    });

    socket.on(
      "queue:status",
      (status: {
        position: number;
        waitingCount: number;
        phaseText?: string;
      }) => {
        setQueueInfo(status);
      },
    );

    socket.on("queue:cooldown", (data: { remainingSeconds: number }) => {
      setCooldownSeconds(data.remainingSeconds);
      setQueueInfo(null);
      setView("onboarding");
    });

    socket.on("safety:message_blocked", (data: { reason: string }) => {
      setSafetyNotice(data.reason);
      setView((current) => (current === "searching" ? "onboarding" : current));
    });

    socket.on(
      "safety:crisis_resources",
      (data: { resources: CrisisResource[] }) => {
        setCrisisResources(data.resources);
      },
    );

    socket.on("chat:matched", (payload: MatchPayload) => {
      setMatch(payload);
      setMessages([]);
      setPartnerTyping(false);
      setPartnerStatusText(null);
      setPartnerLeftReason(null);
      setSafetyNotice(null);
      setCrisisResources(null);
      setHumanAvailable(null);
      setHandoffNotice(null);
      setQueueInfo(null);
      setView("matched");
    });

    socket.on("match:human_available", (payload: HumanAvailablePayload) => {
      setHandoffNotice(null);
      setHumanAvailable(payload);
    });

    socket.on("chat:handoff_unavailable", (data: { reason: string }) => {
      setHumanAvailable(null);
      setHandoffNotice(data.reason);
    });

    socket.on("chat:message", (msg: ChatMessage) => {
      setSafetyNotice(null);
      setPartnerStatusText(null);
      setMessages((prev) => [...prev, msg]);
    });

    socket.on(
      "chat:typing",
      (data: { isTyping: boolean; statusText?: string | null }) => {
        setPartnerTyping(data.isTyping);
        if (data.statusText !== undefined) {
          setPartnerStatusText(data.statusText);
        } else if (data.isTyping) {
          setPartnerStatusText(null);
        }
      },
    );

    socket.on("chat:partner_left", (data: { reason: string }) => {
      setPartnerTyping(false);
      setPartnerLeftReason(data.reason);
    });

    socket.on(
      "chat:renamed",
      (data: { oldHandle: string; newHandle: string }) => {
        setMatch((prev) => {
          if (!prev) return prev;
          if (prev.myHandle === data.oldHandle) {
            return { ...prev, myHandle: data.newHandle };
          }
          if (prev.partnerHandle === data.oldHandle) {
            return { ...prev, partnerHandle: data.newHandle };
          }
          return prev;
        });

        setUser((prev) =>
          prev && prev.displayName === data.oldHandle
            ? { ...prev, displayName: data.newHandle }
            : prev,
        );

        setMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random()}`,
            senderHandle: "system",
            text: `${data.oldHandle} is now known as ${data.newHandle}.`,
            timestamp: Date.now(),
            isSystem: true,
          },
        ]);
      },
    );

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const refreshSocketCookie = () => {
    if (!socketRef.current) return;
    socketRef.current.disconnect();
    socketRef.current.connect();
  };

  const handleToggleMood = (mood: string) => {
    setSelectedMoods((prev) => {
      if (prev.includes(mood)) {
        return prev.filter((m) => m !== mood);
      }
      if (prev.length >= MAX_MOOD_SELECTION) {
        return prev;
      }
      return [...prev, mood];
    });
  };

  const handleStartSearch = () => {
    if (!socketRef.current || cooldownSeconds > 0) return;
    setSafetyNotice(null);
    setPartnerLeftReason(null);
    setQueueInfo(null);
    setView("searching");
    socketRef.current.emit("queue:join", {
      role: selectedRole,
      moods: selectedMoods,
      promptAnswer,
    });
  };

  const handleCancelSearch = () => {
    socketRef.current?.emit("queue:leave");
    setQueueInfo(null);
    setView("onboarding");
  };

  const handleSendMessage = (text: string) => {
    if (!socketRef.current || !match) return;
    setSafetyNotice(null);
    socketRef.current.emit("chat:message", {
      roomId: match.roomId,
      text,
    });
  };

  const handleTypingChange = (isTyping: boolean) => {
    if (!socketRef.current || !match) return;
    socketRef.current.emit("chat:typing", {
      roomId: match.roomId,
      isTyping,
    });
  };

  const resetToOnboarding = () => {
    if (match) {
      socketRef.current?.emit("chat:leave");
    }
    setMatch(null);
    setMessages([]);
    setPartnerTyping(false);
    setPartnerLeftReason(null);
    setCrisisResources(null);
    setHumanAvailable(null);
    setHandoffNotice(null);
    setSafetyNotice(null);
    setSavePromptRoomId(null);
    setView("onboarding");
  };

  const handleSwitchToHuman = () => {
    if (!socketRef.current || !match) return;
    socketRef.current.emit("chat:switch_to_human", { roomId: match.roomId });
  };

  const handleDeclineHumanHandoff = () => {
    setHumanAvailable(null);
    if (!socketRef.current || !match) return;
    socketRef.current.emit("chat:handoff_decline", { roomId: match.roomId });
  };

  const openLanternCard = () => {
    setShowLanternCard(true);
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "lantern_card",
        moods: selectedMoods,
      }),
    }).catch(() => {});
  };

  const handleResumeChat = () => {
    if (match) {
      setSavePromptRoomId(null);
      setView("matched");
      return;
    }
    resetToOnboarding();
  };

  const handleLeaveMatch = () => {
    const hadUserMessages = messages.some(
      (m) => m.senderHandle === match?.myHandle,
    );
    const wasAiWithMessages = Boolean(match?.isAiCompanion) && hadUserMessages;
    const leftRoomId = match?.roomId ?? null;

    if (!user && wasAiWithMessages && leftRoomId) {
      setSavePromptRoomId(leftRoomId);
      setView("save_prompt");
      return;
    }

    if (hadUserMessages) {
      setView("post_chat");
      return;
    }

    resetToOnboarding();
  };

  const handleReportChat = (reason: string) => {
    if (!socketRef.current || !match) return;
    socketRef.current.emit("chat:report", {
      roomId: match.roomId,
      reason,
    });
    resetToOnboarding();
  };

  const handleRenameSelf = (newHandle: string) => {
    if (!socketRef.current || !match) return;
    socketRef.current.emit("chat:rename", {
      roomId: match.roomId,
      newHandle,
    });
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    refreshSocketCookie();
  };

  const activeRole = ROLE_OPTIONS.find((r) => r.id === selectedRole);

  if (view === "matched" && match) {
    return (
      <main className="min-h-dvh-safe flex w-full flex-col justify-center sm:px-6 sm:py-5">
        <ChatRoom
          match={match}
          messages={messages}
          partnerTyping={partnerTyping}
          partnerStatusText={partnerStatusText}
          partnerLeftReason={partnerLeftReason}
          crisisResources={crisisResources}
          safetyWarning={safetyNotice}
          humanAvailable={humanAvailable}
          handoffNotice={handoffNotice}
          onDismissCrisis={() => setCrisisResources(null)}
          onSwitchToHuman={handleSwitchToHuman}
          onDeclineHumanHandoff={handleDeclineHumanHandoff}
          onSendMessage={handleSendMessage}
          onTypingChange={handleTypingChange}
          onRenameSelf={handleRenameSelf}
          onLeaveChat={handleLeaveMatch}
          onReportChat={handleReportChat}
        />
      </main>
    );
  }

  return (
    <main className="min-h-dvh-safe flex w-full flex-col justify-between px-4 py-5 sm:px-8 sm:py-8">
      {/* Floating Center Lantern Dimmer while scrolling (auto-hides after 5s) */}
      {view === "onboarding" && (
        <div
          onMouseEnter={() => {
            hoveringFloatingDimmerRef.current = true;
            if (floatingTimerRef.current) {
              clearTimeout(floatingTimerRef.current);
            }
          }}
          onMouseLeave={() => {
            hoveringFloatingDimmerRef.current = false;
            if (window.scrollY > 80) {
              floatingTimerRef.current = setTimeout(() => {
                setShowFloatingDimmer(false);
              }, 5000);
            }
          }}
          className={`fixed left-1/2 top-4 z-40 -translate-x-1/2 transition-all duration-300 ${
            showFloatingDimmer
              ? "translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-3 opacity-0"
          }`}
        >
          <LanternDimmer />
        </div>
      )}

      {/* Top Navbar */}
      <nav className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-base">
            🏮
          </span>
          <span className="text-base font-semibold tracking-tight text-[#f5f2eb]">
            NightLantern
          </span>
        </div>

        {/* Center Lantern Light Dimmer */}
        <div className="order-3 flex w-full justify-center sm:order-2 sm:w-auto">
          <LanternDimmer />
        </div>

        <div className="order-2 flex flex-1 items-center justify-end gap-2 sm:order-3">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => setShowMemoryDrawer(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-800 bg-[#121116] px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:border-amber-400/50"
              >
                <Brain className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">Memory &amp; History</span>
                <span className="sm:hidden">Memory</span>
              </button>
              <span className="hidden rounded-xl border border-stone-800 bg-[#0c0b10] px-2.5 py-1.5 text-xs text-stone-300 sm:inline">
                {user.username}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex items-center gap-1 rounded-xl border border-stone-800 bg-[#0c0b10] px-2.5 py-1.5 text-xs text-stone-400 transition hover:border-stone-700 hover:text-stone-200"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSavePromptRoomId(null);
                setShowAuthModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-800 bg-[#121116] px-3 py-1.5 text-xs font-medium text-stone-200 transition hover:border-amber-400/50 hover:text-amber-200"
            >
              <LogIn className="h-3.5 w-3.5 text-amber-400" />
              Sign In / Up
            </button>
          )}
        </div>
      </nav>

      <div className="my-auto pt-3 pb-8 sm:pt-4">
        {view === "onboarding" && (
          <>
            <RoleOnboarding
              connected={connected}
              selectedRole={selectedRole}
              selectedMoods={selectedMoods}
              promptAnswer={promptAnswer}
              cooldownSeconds={cooldownSeconds}
              safetyNotice={safetyNotice}
              onSelectRole={setSelectedRole}
              onToggleMood={handleToggleMood}
              onChangePrompt={setPromptAnswer}
              onStartSearch={handleStartSearch}
              onOpenDisclaimer={() => setShowDisclaimer(true)}
            />
            <LandingInfoSections />
          </>
        )}

        {view === "searching" && (
          <div className="mx-auto flex w-full max-w-lg flex-col items-center rounded-3xl border border-amber-200/10 bg-[#121116]/90 p-8 text-center shadow-2xl backdrop-blur-md">
            <Loader2 className="h-9 w-9 animate-spin text-amber-400" />
            <h2 className="mt-5 text-xl font-semibold text-[#f5f2eb]">
              {queueInfo?.phaseText || "Looking for someone right now..."}
            </h2>
            <p className="mt-2 text-sm text-stone-400">
              Searching as{" "}
              <span className="font-semibold text-amber-300">
                {activeRole?.title}
              </span>{" "}
              ({activeRole?.matchHint})
            </p>

            {queueInfo && (
              <p className="mt-2 text-xs text-stone-500">
                Queue position {queueInfo.position} of {queueInfo.waitingCount}{" "}
                waiting
              </p>
            )}

            {selectedMoods.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {selectedMoods.map((mood) => (
                  <span
                    key={mood}
                    className="rounded-full border border-stone-700 bg-[#0c0b10] px-3 py-1 text-xs text-stone-300"
                  >
                    {mood}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleCancelSearch}
              className="mt-7 inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-[#0c0b10] px-4 py-2.5 text-xs font-medium text-stone-300 transition hover:border-stone-600 hover:text-stone-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Cancel &amp; Change Role
            </button>
          </div>
        )}

        {view === "save_prompt" && (
          <div className="relative mx-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-amber-200/10 bg-[#121116]/90 p-7 text-center shadow-2xl backdrop-blur-md">
            <button
              type="button"
              onClick={handleResumeChat}
              aria-label="Back to chat"
              title="Back to chat"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-800 hover:text-stone-100"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10 text-amber-300">
              <BookmarkCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#f5f2eb]">
              Save this chat with Hearth?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-400">
              Sign in or create a free account to keep this conversation and a
              short Memory Summary so Hearth remembers your context next time.
            </p>
            <div className="mt-6 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-amber-300"
              >
                Sign In / Create Account to Save
              </button>
              <button
                type="button"
                onClick={openLanternCard}
                className="w-full rounded-xl border border-amber-400/40 bg-amber-500/10 py-2.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
              >
                Create a Shareable Lantern Card
              </button>
              <button
                type="button"
                onClick={resetToOnboarding}
                className="w-full rounded-xl border border-stone-800 bg-[#0c0b10] py-2.5 text-xs font-medium text-stone-400 transition hover:border-stone-700 hover:text-stone-200"
              >
                No thanks, return home
              </button>
            </div>
            <PostChatFeedbackCard pageContext="save_prompt" />
          </div>
        )}

        {view === "post_chat" && (
          <div className="relative mx-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-amber-200/10 bg-[#121116]/90 p-7 text-center shadow-2xl backdrop-blur-md">
            <button
              type="button"
              onClick={handleResumeChat}
              aria-label="Back to chat"
              title="Back to chat"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-800 hover:text-stone-100"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10 text-amber-300">
              <BookmarkCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#f5f2eb]">
              Thanks for showing up tonight
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-400">
              Want to create an anonymous Lantern Card to share on your story,
              or head back to start a new conversation?
            </p>
            <div className="mt-6 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={openLanternCard}
                className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-amber-300"
              >
                Create Shareable Lantern Card
              </button>
              <button
                type="button"
                onClick={resetToOnboarding}
                className="w-full rounded-xl border border-stone-800 bg-[#0c0b10] py-2.5 text-xs font-medium text-stone-300 transition hover:border-stone-700 hover:text-stone-100"
              >
                Return Home
              </button>
            </div>
            <PostChatFeedbackCard pageContext="post_chat" />
          </div>
        )}
      </div>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center text-xs text-stone-500">
        <span>
          100% Free · Anonymous · Optional Memory for Hearth · Be kind to one
          another
        </span>
        <span aria-hidden="true">·</span>
        <Link
          href="/about"
          className="underline decoration-stone-700 underline-offset-2 transition hover:text-amber-300"
        >
          About
        </Link>
        <span aria-hidden="true">·</span>
        <Link
          href="/guides"
          className="underline decoration-stone-700 underline-offset-2 transition hover:text-amber-300"
        >
          Guides
        </Link>
        <span aria-hidden="true">·</span>
        <Link
          href="/safety"
          className="underline decoration-stone-700 underline-offset-2 transition hover:text-amber-300"
        >
          Safety &amp; Helplines
        </Link>
        <span aria-hidden="true">·</span>
        <Link
          href="/privacy"
          className="underline decoration-stone-700 underline-offset-2 transition hover:text-amber-300"
        >
          Privacy
        </Link>
        <span aria-hidden="true">·</span>
        <Link
          href="/terms"
          className="underline decoration-stone-700 underline-offset-2 transition hover:text-amber-300"
        >
          Terms
        </Link>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setShowDisclaimer(true)}
          className="underline decoration-stone-700 underline-offset-2 transition hover:text-amber-300"
        >
          Quick Disclaimer
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setShowFeedbackModal(true)}
          className="underline decoration-stone-700 underline-offset-2 transition hover:text-amber-300"
        >
          Share Feedback
        </button>
      </footer>

      {showAuthModal && (
        <AuthModal
          saveRoomId={savePromptRoomId}
          onClose={() => setShowAuthModal(false)}
          onSuccess={(loggedInUser) => {
            setUser(loggedInUser);
            setShowAuthModal(false);
            refreshSocketCookie();
            if (view === "save_prompt") {
              resetToOnboarding();
            }
          }}
        />
      )}

      {showMemoryDrawer && user && (
        <MemoryDrawer
          onClose={() => setShowMemoryDrawer(false)}
          onMemoryUpdated={(summary) =>
            setUser((prev) =>
              prev ? { ...prev, memorySummary: summary } : null,
            )
          }
        />
      )}

      {showLanternCard && (
        <LanternCardModal
          initialMoods={selectedMoods}
          onClose={() => setShowLanternCard(false)}
        />
      )}

      {showDisclaimer && (
        <SafetyDisclaimerModal onClose={() => setShowDisclaimer(false)} />
      )}

      {showFeedbackModal && (
        <FeedbackModal onClose={() => setShowFeedbackModal(false)} />
      )}
    </main>
  );
}
