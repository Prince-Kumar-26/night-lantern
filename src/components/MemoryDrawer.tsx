"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Brain,
  Check,
  MessageSquare,
  Trash2,
  X,
} from "lucide-react";
import type { SavedConversation, SavedMessage } from "@/lib/types";

interface MemoryDrawerProps {
  onClose: () => void;
  onMemoryUpdated: (summary: string) => void;
}

export function MemoryDrawer({ onClose, onMemoryUpdated }: MemoryDrawerProps) {
  const [loading, setLoading] = useState(true);
  const [memorySummary, setMemorySummary] = useState("");
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [selectedConvo, setSelectedConvo] = useState<SavedConversation | null>(
    null,
  );
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    fetch("/api/memory")
      .then((res) => res.json())
      .then(
        (data: {
          memorySummary?: string;
          conversations?: SavedConversation[];
        }) => {
          setMemorySummary(data.memorySummary ?? "");
          setConversations(data.conversations ?? []);
        },
      )
      .finally(() => setLoading(false));
  }, []);

  const handleSaveSummary = async (nextValue: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/memory/summary", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memorySummary: nextValue }),
      });
      if (res.ok) {
        setMemorySummary(nextValue);
        onMemoryUpdated(nextValue);
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleOpenConversation = async (convo: SavedConversation) => {
    setSelectedConvo(convo);
    const res = await fetch(`/api/memory/conversations/${convo.id}`);
    if (res.ok) {
      const data = (await res.json()) as { messages?: SavedMessage[] };
      setMessages(data.messages ?? []);
    }
  };

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex justify-end bg-[#09090b]/80 backdrop-blur-sm">
      <div className="animate-modal-in flex h-full w-full max-w-lg flex-col border-l border-amber-200/15 bg-[#121116] shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {selectedConvo ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedConvo(null);
                  setMessages([]);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                aria-label="Back to list"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <Brain className="h-5 w-5 text-amber-400" />
            )}
            <h2 className="text-base font-semibold text-slate-100">
              {selectedConvo ? selectedConvo.title : "Memory & Saved Chats"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="text-sm text-slate-400">Loading your notes...</p>
          ) : selectedConvo ? (
            <div className="space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.sender === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      m.sender === "user"
                        ? "border border-amber-500/30 bg-amber-500/20 text-amber-50"
                        : "border border-slate-700/70 bg-slate-800/80 text-slate-100"
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="mt-1 text-[10px] text-slate-500">
                    {m.sender === "user" ? "You" : "Hearth"} ·{" "}
                    {new Date(m.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Personal Memory Summary Box */}
              <section className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-100">
                    Personal Memory Notes
                  </h3>
                  {savedToast && (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                      Saved
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Hearth keeps a short summary here so it remembers your context
                  even with a small context window.{" "}
                  <span className="text-slate-300">
                    Only you and Hearth can see this—never shared with human
                    users.
                  </span>
                </p>

                <textarea
                  rows={4}
                  value={memorySummary}
                  onChange={(e) => setMemorySummary(e.target.value)}
                  placeholder="No memory notes yet. Chat with Hearth and your key notes will appear here."
                  className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs leading-relaxed text-slate-200 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />

                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={saving || !memorySummary}
                    onClick={() => handleSaveSummary("")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Memory
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveSummary(memorySummary)}
                    className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </section>

              {/* Saved Conversations */}
              <section>
                <h3 className="mb-3 text-sm font-semibold text-slate-100">
                  Saved Hearth Conversations ({conversations.length})
                </h3>
                {conversations.length === 0 ? (
                  <p className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-4 text-xs text-slate-400">
                    No saved conversations yet. When you chat with Hearth while
                    signed in, they appear here automatically.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {conversations.map((convo) => (
                      <button
                        key={convo.id}
                        type="button"
                        onClick={() => handleOpenConversation(convo)}
                        className="flex w-full items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 text-left transition hover:border-slate-700 hover:bg-slate-900"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <MessageSquare className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <p className="truncate text-sm font-medium text-slate-200">
                              {convo.title}
                            </p>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {new Date(convo.updatedAt).toLocaleString()}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
