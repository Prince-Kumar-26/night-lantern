"use client";

import { useState } from "react";
import { Lock, User, X } from "lucide-react";
import type { AuthUser } from "@/lib/types";

interface AuthModalProps {
  saveRoomId?: string | null;
  onClose: () => void;
  onSuccess: (user: AuthUser, savedConversation: boolean) => void;
}

export function AuthModal({ saveRoomId, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"signup" | "login">(
    saveRoomId ? "signup" : "login",
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          saveRoomId: saveRoomId ?? undefined,
        }),
      });

      const data = (await res.json()) as {
        user?: AuthUser;
        savedConversation?: boolean;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error || "Something went wrong.");
        return;
      }

      onSuccess(data.user, Boolean(data.savedConversation));
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/80 px-4 backdrop-blur-sm">
      <div className="animate-modal-in w-full max-w-md rounded-3xl border border-amber-200/15 bg-[#121116] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {saveRoomId
                ? "Save your chat with Hearth"
                : mode === "signup"
                  ? "Create an optional account"
                  : "Welcome back"}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {saveRoomId
                ? "Sign in or create a quick account to keep this conversation and your personal Memory Notes."
                : "Accounts are 100% optional—only needed if you want to save Hearth chats & Memory Notes."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${
              mode === "login"
                ? "bg-slate-800 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-medium transition ${
              mode === "signup"
                ? "bg-slate-800 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="auth-username"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                id="auth-username"
                type="text"
                required
                minLength={3}
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., quiet_owl"
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "signup"
                ? saveRoomId
                  ? "Create Account & Save Chat"
                  : "Create Account"
                : saveRoomId
                  ? "Sign In & Save Chat"
                  : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
