import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  AuthUser,
  SavedConversation,
  SavedMessage,
} from "../lib/types";

const DATA_DIR = process.env.DATA_DIR?.trim()
  ? path.resolve(process.env.DATA_DIR.trim())
  : path.join(process.cwd(), "data");
mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, "nightlantern.db");
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    memory_summary TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS hearth_conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    moods TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS hearth_messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    text TEXT NOT NULL,
    timestamp INTEGER NOT NULL,
    FOREIGN KEY (conversation_id) REFERENCES hearth_conversations(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS analytics_events (
    id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    role TEXT,
    moods TEXT NOT NULL DEFAULT '[]',
    duration_bucket TEXT,
    meta TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events(created_at);
  CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_events(event_type);
  CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY,
    rating TEXT,
    category TEXT NOT NULL DEFAULT 'general',
    message TEXT NOT NULL,
    page_context TEXT NOT NULL DEFAULT '/',
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at);
`);

try {
  db.exec("ALTER TABLE users ADD COLUMN display_name TEXT NOT NULL DEFAULT ''");
} catch {
  // Column already exists
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return timingSafeEqual(keyBuf, derivedBuf);
}

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function createUser(
  username: string,
  password: string,
): AuthUser | { error: string } {
  const cleanName = username.trim();
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(cleanName)) {
    return {
      error: "Username must be 3–24 characters (letters, numbers, underscores).",
    };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  const existing = db
    .prepare("SELECT id FROM users WHERE LOWER(username) = LOWER(?)")
    .get(cleanName) as { id: string } | undefined;
  if (existing) {
    return { error: "That username is already taken." };
  }

  const id = randomUUID();
  const passwordHash = hashPassword(password);
  db.prepare(
    "INSERT INTO users (id, username, display_name, password_hash, memory_summary, created_at) VALUES (?, ?, ?, ?, '', ?)",
  ).run(id, cleanName, cleanName, passwordHash, Date.now());

  return { id, username: cleanName, displayName: cleanName, memorySummary: "" };
}

export function authenticateUser(
  username: string,
  password: string,
): AuthUser | null {
  const row = db
    .prepare(
      "SELECT id, username, display_name, password_hash, memory_summary FROM users WHERE LOWER(username) = LOWER(?)",
    )
    .get(username.trim()) as
    | {
        id: string;
        username: string;
        display_name: string;
        password_hash: string;
        memory_summary: string;
      }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name || row.username,
    memorySummary: row.memory_summary,
  };
}

export function createSession(userId: string): string {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  db.prepare(
    "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
  ).run(token, userId, now, now + SESSION_TTL_MS);
  return token;
}

export function getUserBySessionToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.memory_summary, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`,
    )
    .get(token) as
    | {
        id: string;
        username: string;
        display_name: string;
        memory_summary: string;
        expires_at: number;
      }
    | undefined;

  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name || row.username,
    memorySummary: row.memory_summary,
  };
}

export function updateUserDisplayName(
  userId: string,
  displayName: string,
): void {
  db.prepare("UPDATE users SET display_name = ? WHERE id = ?").run(
    displayName.trim().slice(0, 24),
    userId,
  );
}

export function deleteSession(token: string | undefined): void {
  if (!token) return;
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

/** Deletes expired auth sessions so the sessions table stays compact over time. */
export function pruneExpiredSessions(): number {
  const info = db
    .prepare("DELETE FROM sessions WHERE expires_at < ?")
    .run(Date.now());
  return Number(info.changes ?? 0);
}

pruneExpiredSessions();
setInterval(() => {
  pruneExpiredSessions();
}, 6 * 60 * 60 * 1000).unref();

export function updateUserMemorySummary(
  userId: string,
  summary: string,
): void {
  db.prepare("UPDATE users SET memory_summary = ? WHERE id = ?").run(
    summary.slice(0, 1200),
    userId,
  );
}

export function saveHearthConversation(params: {
  conversationId: string;
  userId: string;
  title: string;
  moods: string[];
  messages: { sender: "user" | "hearth"; text: string; timestamp: number }[];
}): void {
  const now = Date.now();
  const existing = db
    .prepare("SELECT id FROM hearth_conversations WHERE id = ? AND user_id = ?")
    .get(params.conversationId, params.userId) as { id: string } | undefined;

  if (!existing) {
    db.prepare(
      "INSERT INTO hearth_conversations (id, user_id, title, moods, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      params.conversationId,
      params.userId,
      params.title.slice(0, 100),
      JSON.stringify(params.moods),
      now,
      now,
    );
  } else {
    db.prepare(
      "UPDATE hearth_conversations SET updated_at = ? WHERE id = ?",
    ).run(now, params.conversationId);
  }

  db.prepare("DELETE FROM hearth_messages WHERE conversation_id = ?").run(
    params.conversationId,
  );

  const insertMsg = db.prepare(
    "INSERT INTO hearth_messages (id, conversation_id, sender, text, timestamp) VALUES (?, ?, ?, ?, ?)",
  );
  for (const msg of params.messages) {
    insertMsg.run(
      randomUUID(),
      params.conversationId,
      msg.sender,
      msg.text,
      msg.timestamp,
    );
  }
}

export function appendHearthMessage(params: {
  conversationId: string;
  userId: string;
  title: string;
  moods: string[];
  sender: "user" | "hearth";
  text: string;
  timestamp: number;
}): void {
  const now = Date.now();
  const existing = db
    .prepare("SELECT id FROM hearth_conversations WHERE id = ?")
    .get(params.conversationId) as { id: string } | undefined;

  if (!existing) {
    db.prepare(
      "INSERT INTO hearth_conversations (id, user_id, title, moods, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(
      params.conversationId,
      params.userId,
      params.title.slice(0, 100),
      JSON.stringify(params.moods),
      now,
      now,
    );
  } else {
    db.prepare(
      "UPDATE hearth_conversations SET updated_at = ? WHERE id = ?",
    ).run(now, params.conversationId);
  }

  db.prepare(
    "INSERT INTO hearth_messages (id, conversation_id, sender, text, timestamp) VALUES (?, ?, ?, ?, ?)",
  ).run(
    randomUUID(),
    params.conversationId,
    params.sender,
    params.text,
    params.timestamp,
  );
}

export function listUserConversations(userId: string): SavedConversation[] {
  const rows = db
    .prepare(
      "SELECT id, title, moods, created_at, updated_at FROM hearth_conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT 30",
    )
    .all(userId) as {
    id: string;
    title: string;
    moods: string;
    created_at: number;
    updated_at: number;
  }[];

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    moods: JSON.parse(r.moods) as string[],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export function getConversationMessages(
  userId: string,
  conversationId: string,
): SavedMessage[] | null {
  const owner = db
    .prepare("SELECT id FROM hearth_conversations WHERE id = ? AND user_id = ?")
    .get(conversationId, userId) as { id: string } | undefined;

  if (!owner) return null;

  const rows = db
    .prepare(
      "SELECT id, conversation_id, sender, text, timestamp FROM hearth_messages WHERE conversation_id = ? ORDER BY timestamp ASC",
    )
    .all(conversationId) as {
    id: string;
    conversation_id: string;
    sender: "user" | "hearth";
    text: string;
    timestamp: number;
  }[];

  return rows.map((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    sender: r.sender,
    text: r.text,
    timestamp: r.timestamp,
  }));
}

export type AnalyticsEventType =
  | "landing_view"
  | "queue_join"
  | "queue_abandon"
  | "match_human"
  | "match_hearth"
  | "human_handoff"
  | "chat_end"
  | "lantern_card"
  | "feedback_submit"
  | "signup";

export function durationToBucket(durationMs: number): string {
  const sec = durationMs / 1000;
  if (sec < 30) return "<30s";
  if (sec < 120) return "30s-2m";
  if (sec < 600) return "2m-10m";
  return "10m+";
}

/** Records an anonymous aggregate funnel event (zero PII or message text). */
export function recordAnalyticsEvent(params: {
  eventType: AnalyticsEventType;
  role?: string | null;
  moods?: string[];
  durationBucket?: string | null;
  meta?: string | null;
}): void {
  try {
    db.prepare(
      "INSERT INTO analytics_events (id, event_type, role, moods, duration_bucket, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(
      randomUUID(),
      params.eventType,
      params.role ? params.role.slice(0, 24) : null,
      JSON.stringify((params.moods ?? []).slice(0, 3)),
      params.durationBucket ? params.durationBucket.slice(0, 24) : null,
      params.meta ? params.meta.slice(0, 64) : null,
      Date.now(),
    );
  } catch (err) {
    console.warn("[analytics] failed to record event:", err);
  }
}

export function saveFeedback(params: {
  rating?: string | null;
  category?: string;
  message?: string;
  pageContext?: string;
}): { id: string; createdAt: number } {
  const id = randomUUID();
  const createdAt = Date.now();
  const cleanCategory = (params.category || "general").trim().slice(0, 32);
  const cleanRating = params.rating ? params.rating.trim().slice(0, 24) : null;
  const cleanMessage = (params.message || "").trim().slice(0, 500);
  const cleanContext = (params.pageContext || "/").trim().slice(0, 64);

  db.prepare(
    "INSERT INTO feedback (id, rating, category, message, page_context, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(id, cleanRating, cleanCategory, cleanMessage, cleanContext, createdAt);

  return { id, createdAt };
}

export function listFeedback(limit = 50): {
  id: string;
  rating: string | null;
  category: string;
  message: string;
  pageContext: string;
  createdAt: number;
}[] {
  const rows = db
    .prepare(
      "SELECT id, rating, category, message, page_context, created_at FROM feedback ORDER BY created_at DESC LIMIT ?",
    )
    .all(limit) as {
    id: string;
    rating: string | null;
    category: string;
    message: string;
    page_context: string;
    created_at: number;
  }[];

  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    category: r.category,
    message: r.message,
    pageContext: r.page_context,
    createdAt: r.created_at,
  }));
}

function queryEventCounts(sinceMs: number): Record<string, number> {
  const rows = db
    .prepare(
      "SELECT event_type, COUNT(*) as cnt FROM analytics_events WHERE created_at >= ? GROUP BY event_type",
    )
    .all(sinceMs) as { event_type: string; cnt: number }[];
  const out: Record<string, number> = {};
  for (const r of rows) {
    out[r.event_type] = Number(r.cnt);
  }
  return out;
}

export function getAnalyticsFunnelSummary() {
  const now = Date.now();
  const last24h = queryEventCounts(now - 24 * 60 * 60 * 1000);
  const last7d = queryEventCounts(now - 7 * 24 * 60 * 60 * 1000);
  const allTime = queryEventCounts(0);

  const roles = db
    .prepare(
      "SELECT role, COUNT(*) as cnt FROM analytics_events WHERE event_type = 'queue_join' AND role IS NOT NULL GROUP BY role ORDER BY cnt DESC",
    )
    .all() as { role: string; cnt: number }[];

  const durations = db
    .prepare(
      "SELECT duration_bucket as bucket, COUNT(*) as cnt FROM analytics_events WHERE event_type = 'chat_end' AND duration_bucket IS NOT NULL GROUP BY duration_bucket ORDER BY cnt DESC",
    )
    .all() as { bucket: string; cnt: number }[];

  const matchModes = db
    .prepare(
      "SELECT meta as mode, COUNT(*) as cnt FROM analytics_events WHERE event_type = 'match_human' AND meta IS NOT NULL GROUP BY meta",
    )
    .all() as { mode: string; cnt: number }[];

  const moodRows = db
    .prepare(
      "SELECT moods FROM analytics_events WHERE event_type = 'queue_join' ORDER BY created_at DESC LIMIT 500",
    )
    .all() as { moods: string }[];

  const moodCounts = new Map<string, number>();
  for (const row of moodRows) {
    try {
      const parsed = JSON.parse(row.moods) as string[];
      for (const m of parsed) {
        moodCounts.set(m, (moodCounts.get(m) ?? 0) + 1);
      }
    } catch {
      // ignore invalid JSON
    }
  }
  const topMoods = Array.from(moodCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([mood, count]) => ({ mood, count }));

  return {
    last24h,
    last7d,
    allTime,
    roles,
    durations,
    matchModes,
    topMoods,
  };
}

/**
 * Returns read-only counts and recent sanitized rows from every SQLite table.
 * Password hashes and raw session tokens are strictly excluded.
 */
export function getAdminDbSnapshot() {
  const counts = {
    users: Number(
      (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c,
    ),
    sessions: Number(
      (db.prepare("SELECT COUNT(*) as c FROM sessions").get() as { c: number })
        .c,
    ),
    hearthConversations: Number(
      (
        db
          .prepare("SELECT COUNT(*) as c FROM hearth_conversations")
          .get() as { c: number }
      ).c,
    ),
    hearthMessages: Number(
      (
        db
          .prepare("SELECT COUNT(*) as c FROM hearth_messages")
          .get() as { c: number }
      ).c,
    ),
    analyticsEvents: Number(
      (
        db
          .prepare("SELECT COUNT(*) as c FROM analytics_events")
          .get() as { c: number }
      ).c,
    ),
    feedback: Number(
      (db.prepare("SELECT COUNT(*) as c FROM feedback").get() as { c: number })
        .c,
    ),
  };

  const users = db
    .prepare(
      "SELECT id, username, display_name, memory_summary, created_at FROM users ORDER BY created_at DESC LIMIT 50",
    )
    .all();

  const sessions = db
    .prepare(
      "SELECT s.user_id, u.username, s.created_at, s.expires_at FROM sessions s LEFT JOIN users u ON u.id = s.user_id ORDER BY s.created_at DESC LIMIT 50",
    )
    .all();

  const conversations = db
    .prepare(
      "SELECT c.id, c.user_id, u.username, c.title, c.moods, c.created_at, c.updated_at, (SELECT COUNT(*) FROM hearth_messages m WHERE m.conversation_id = c.id) as message_count FROM hearth_conversations c LEFT JOIN users u ON u.id = c.user_id ORDER BY c.updated_at DESC LIMIT 50",
    )
    .all();

  const recentEvents = db
    .prepare(
      "SELECT id, event_type, role, moods, duration_bucket, meta, created_at FROM analytics_events ORDER BY created_at DESC LIMIT 60",
    )
    .all();

  const recentMessages = db
    .prepare(
      "SELECT m.id, m.conversation_id, m.sender, SUBSTR(m.text, 1, 240) as text_preview, m.timestamp FROM hearth_messages m ORDER BY m.timestamp DESC LIMIT 50",
    )
    .all();

  return {
    dbPath: DB_PATH,
    counts,
    tables: {
      users,
      sessions,
      hearth_conversations: conversations,
      hearth_messages: recentMessages,
      analytics_events: recentEvents,
      feedback: listFeedback(50),
    },
  };
}
