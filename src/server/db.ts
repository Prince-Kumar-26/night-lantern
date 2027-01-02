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
