"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Database,
  KeyRound,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import type { FeedbackItem } from "@/lib/types";

interface FunnelStats {
  last24h: Record<string, number>;
  last7d: Record<string, number>;
  allTime: Record<string, number>;
  roles: { role: string; cnt: number }[];
  durations: { bucket: string; cnt: number }[];
  matchModes: { mode: string; cnt: number }[];
  topMoods: { mood: string; count: number }[];
}

interface AdminOverviewResponse {
  funnel: FunnelStats;
  feedback: FeedbackItem[];
  db: {
    dbPath: string;
    counts: {
      users: number;
      sessions: number;
      hearthConversations: number;
      hearthMessages: number;
      analyticsEvents: number;
      feedback: number;
    };
    tables: Record<string, Record<string, unknown>[]>;
  };
}

type TableName =
  | "users"
  | "sessions"
  | "hearth_conversations"
  | "hearth_messages"
  | "feedback"
  | "analytics_events";

const TABLE_LABELS: { key: TableName; label: string }[] = [
  { key: "users", label: "Users" },
  { key: "sessions", label: "Sessions" },
  { key: "hearth_conversations", label: "Hearth Chats" },
  { key: "hearth_messages", label: "Hearth Messages" },
  { key: "feedback", label: "Feedback" },
  { key: "analytics_events", label: "Funnel Events" },
];

function formatDate(ms: unknown): string {
  if (typeof ms !== "number") return String(ms ?? "-");
  return new Date(ms).toLocaleString();
}

export function InsightsDashboard() {
  const [secret, setSecret] = useState("");
  const [savedSecret, setSavedSecret] = useState<string | null>(null);
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [windowKey, setWindowKey] = useState<"last24h" | "last7d" | "allTime">(
    "last24h",
  );
  const [activeTable, setActiveTable] = useState<TableName>("users");

  const loadOverview = async (adminKey: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", {
        headers: { "x-admin-secret": adminKey },
      });
      const json = (await res.json()) as AdminOverviewResponse & {
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "Could not unlock Creator Insights.");
        if (res.status === 401) {
          sessionStorage.removeItem("nl_admin_secret");
          setSavedSecret(null);
          setData(null);
        }
        return;
      }
      sessionStorage.setItem("nl_admin_secret", adminKey);
      setSavedSecret(adminKey);
      setData(json);
    } catch {
      setError("Network error while loading insights.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const existing = sessionStorage.getItem("nl_admin_secret");
    if (existing) {
      setSecret(existing);
      void loadOverview(existing);
    }
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!secret.trim()) return;
    void loadOverview(secret.trim());
  };

  const handleLock = () => {
    sessionStorage.removeItem("nl_admin_secret");
    setSavedSecret(null);
    setData(null);
    setSecret("");
  };

  if (!data || !savedSecret) {
    return (
      <main className="min-h-dvh-safe flex w-full flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-amber-200/15 bg-[#121116] p-7 shadow-2xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-stone-400 transition hover:text-amber-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to NightLantern
          </Link>

          <div className="mt-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-300">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-[#f5f2eb]">
                Creator Insights &amp; DB
              </h1>
              <p className="text-xs text-stone-400">
                Private funnel stats, feedback inbox, and live SQLite explorer.
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-secret"
                className="text-xs font-medium text-stone-300"
              >
                Admin Secret (<code>ADMIN_SECRET</code>)
              </label>
              <input
                id="admin-secret"
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="Enter your ADMIN_SECRET..."
                className="mt-1.5 w-full rounded-xl border border-stone-800 bg-[#0c0b10] px-3.5 py-2.5 text-sm text-[#f5f2eb] placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !secret.trim()}
              className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-amber-300 disabled:opacity-50"
            >
              {loading ? "Checking..." : "Unlock Insights"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const metrics = data.funnel[windowKey] ?? {};
  const tableRows = data.db.tables[activeTable] ?? [];

  return (
    <main className="min-h-dvh-safe mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800/80 pb-5">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-stone-400 transition hover:text-amber-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to NightLantern
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#f5f2eb]">
            Creator Insights &amp; Database Explorer
          </h1>
          <p className="mt-1 text-xs text-stone-400">
            SQLite file: <code>{data.db.dbPath}</code> · Anonymous funnel
            counters contain zero message text or PII.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadOverview(savedSecret)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-800 bg-[#121116] px-3.5 py-2 text-xs font-medium text-stone-200 transition hover:border-amber-400/50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="rounded-xl border border-stone-800 bg-[#0c0b10] px-3.5 py-2 text-xs text-stone-400 transition hover:border-stone-700 hover:text-stone-200"
          >
            Lock
          </button>
        </div>
      </header>

      {/* Funnel Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-semibold text-[#f5f2eb]">
              Anonymous Product Funnel
            </h2>
          </div>
          <div className="flex rounded-xl border border-stone-800 bg-[#0c0b10] p-1 text-xs">
            {(
              [
                ["last24h", "Last 24h"],
                ["last7d", "7 Days"],
                ["allTime", "All Time"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setWindowKey(key)}
                className={`rounded-lg px-3 py-1 font-medium transition ${
                  windowKey === key
                    ? "bg-amber-400 text-stone-950"
                    : "text-stone-400 hover:text-stone-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            ["Site Visits", metrics.landing_view ?? 0],
            ["Queue Starts", metrics.queue_join ?? 0],
            ["Queue Abandoned", metrics.queue_abandon ?? 0],
            ["Human Matches", metrics.match_human ?? 0],
            ["Hearth AI Matches", metrics.match_hearth ?? 0],
            ["Human Handoffs", metrics.human_handoff ?? 0],
            ["Chats Completed", metrics.chat_end ?? 0],
            ["Lantern Cards", metrics.lantern_card ?? 0],
            ["Account Signups", metrics.signup ?? 0],
            ["Feedback Sent", metrics.feedback_submit ?? 0],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="rounded-2xl border border-stone-800/90 bg-[#121116] p-4"
            >
              <p className="text-xs text-stone-400">{label}</p>
              <p className="mt-1.5 text-2xl font-bold text-amber-300">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-stone-800/90 bg-[#121116] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Chosen Roles (All Time)
            </h3>
            <ul className="mt-3 space-y-1.5 text-sm">
              {data.funnel.roles.length === 0 ? (
                <li className="text-xs text-stone-500">No queue data yet.</li>
              ) : (
                data.funnel.roles.map((r) => (
                  <li
                    key={r.role}
                    className="flex items-center justify-between text-stone-300"
                  >
                    <span className="capitalize">{r.role}</span>
                    <span className="font-semibold text-amber-300">
                      {r.cnt}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="rounded-2xl border border-stone-800/90 bg-[#121116] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Chat Durations &amp; Bridges
            </h3>
            <ul className="mt-3 space-y-1.5 text-sm">
              {data.funnel.durations.length === 0 ? (
                <li className="text-xs text-stone-500">No ended chats yet.</li>
              ) : (
                data.funnel.durations.map((d) => (
                  <li
                    key={d.bucket}
                    className="flex items-center justify-between text-stone-300"
                  >
                    <span>{d.bucket}</span>
                    <span className="font-semibold text-amber-300">
                      {d.cnt}
                    </span>
                  </li>
                ))
              )}
              {data.funnel.matchModes.map((m) => (
                <li
                  key={m.mode}
                  className="flex items-center justify-between border-t border-stone-800/70 pt-1.5 text-xs text-stone-400"
                >
                  <span>Human mode: {m.mode}</span>
                  <span className="font-semibold text-stone-200">{m.cnt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-stone-800/90 bg-[#121116] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Top Moods
            </h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {data.funnel.topMoods.length === 0 ? (
                <p className="text-xs text-stone-500">No mood selections yet.</p>
              ) : (
                data.funnel.topMoods.map((m) => (
                  <span
                    key={m.mood}
                    className="rounded-full border border-stone-700 bg-[#0c0b10] px-2.5 py-1 text-xs text-stone-300"
                  >
                    {m.mood} ·{" "}
                    <strong className="text-amber-300">{m.count}</strong>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Feedback Inbox */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-amber-400" />
          <h2 className="text-base font-semibold text-[#f5f2eb]">
            User Feedback ({data.db.counts.feedback})
          </h2>
        </div>

        {data.feedback.length === 0 ? (
          <div className="rounded-2xl border border-stone-800/90 bg-[#121116] p-5 text-xs text-stone-400">
            No user feedback submitted yet. Once visitors rate a chat or use the
            footer &ldquo;Share Feedback&rdquo; form, it will appear here.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.feedback.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-stone-800/90 bg-[#121116] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-medium capitalize text-amber-200">
                      {item.category}
                    </span>
                    {item.rating && (
                      <span className="rounded-full border border-stone-700 bg-[#0c0b10] px-2 py-0.5 capitalize text-stone-300">
                        {item.rating.replace("_", " ")}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-stone-500">
                    {formatDate(item.createdAt)}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-stone-200">
                  {item.message || "(Rating only — no written comment)"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Full Database Explorer */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-semibold text-[#f5f2eb]">
              Whole SQLite Database (Read-Only)
            </h2>
          </div>
          <span className="text-xs text-stone-400">
            Users: {data.db.counts.users} · Sessions: {data.db.counts.sessions}{" "}
            · Hearth Chats: {data.db.counts.hearthConversations} · Messages:{" "}
            {data.db.counts.hearthMessages}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {TABLE_LABELS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTable(tab.key)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                activeTable === tab.key
                  ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                  : "border-stone-800 bg-[#121116] text-stone-400 hover:border-stone-700 hover:text-stone-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-stone-800/90 bg-[#121116]">
          {tableRows.length === 0 ? (
            <p className="p-5 text-xs text-stone-400">
              This table currently has 0 rows.
            </p>
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-800 bg-[#0c0b10] text-stone-400">
                  {Object.keys(tableRows[0]).map((col) => (
                    <th key={col} className="whitespace-nowrap px-4 py-2.5">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-stone-800/60 text-stone-300 last:border-b-0"
                  >
                    {Object.entries(row).map(([col, val]) => {
                      const isTimestamp =
                        col === "created_at" ||
                        col === "updated_at" ||
                        col === "expires_at" ||
                        col === "timestamp";
                      const display = isTimestamp
                        ? formatDate(val)
                        : typeof val === "string"
                          ? val || "-"
                          : String(val ?? "-");
                      return (
                        <td
                          key={col}
                          className="max-w-[260px] truncate px-4 py-2.5"
                          title={display}
                        >
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </main>
  );
}
