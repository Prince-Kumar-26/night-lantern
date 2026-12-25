import type { IncomingMessage, ServerResponse } from "node:http";
import {
  authenticateUser,
  createSession,
  createUser,
  deleteSession,
  getConversationMessages,
  getUserBySessionToken,
  listUserConversations,
  saveHearthConversation,
  updateUserMemorySummary,
} from "./db";
import type { HearthAgentManager } from "./hearthAgent";

const COOKIE_NAME = "nl_session";

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

function isHttpsRequest(req: IncomingMessage): boolean {
  const proto = req.headers["x-forwarded-proto"];
  if (typeof proto === "string") {
    return proto.split(",")[0].trim().toLowerCase() === "https";
  }
  return false;
}

function setSessionCookie(
  req: IncomingMessage,
  res: ServerResponse,
  token: string,
): void {
  const maxAge = 30 * 24 * 60 * 60;
  const secureFlag = isHttpsRequest(req) ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureFlag}`,
  );
}

function clearSessionCookie(req: IncomingMessage, res: ServerResponse): void {
  const secureFlag = isHttpsRequest(req) ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
  );
}

const MAX_BODY_BYTES = 64 * 1024; // 64 KB
const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_ATTEMPTS = 15;
const authAttempts = new Map<string, { count: number; resetAt: number }>();

function isAuthRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > AUTH_MAX_ATTEMPTS;
}

async function readJsonBody<T>(req: IncomingMessage): Promise<T | null> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_BODY_BYTES) {
      return null;
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return null;
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as T;
  } catch {
    return null;
  }
}

async function persistArchivedRoomForUser(
  hearth: HearthAgentManager,
  userId: string,
  existingMemory: string,
  roomId?: string,
): Promise<string> {
  if (!roomId) return existingMemory;
  const session =
    hearth.consumeArchivedSession(roomId) ?? hearth.getSession(roomId);
  if (!session) return existingMemory;

  session.memorySummary = existingMemory;
  const updatedSummary = await hearth.updateMemorySummary(session);
  updateUserMemorySummary(userId, updatedSummary);

  const title =
    session.promptAnswer ||
    (session.moods.length > 0
      ? `Hearth · ${session.moods.join(", ")}`
      : "Late-night chat with Hearth");

  saveHearthConversation({
    conversationId: session.roomId,
    userId,
    title,
    moods: session.moods,
    messages: session.fullLog,
  });

  return updatedSummary;
}

export async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse,
  hearth: HearthAgentManager,
): Promise<boolean> {
  const url = req.url?.split("?")[0] ?? "";
  if (!url.startsWith("/api/")) return false;

  if (req.method === "GET" && url === "/api/health") {
    sendJson(res, 200, { ok: true, uptime: Math.round(process.uptime()) });
    return true;
  }

  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  const currentUser = getUserBySessionToken(token);

  if (req.method === "GET" && url === "/api/auth/me") {
    sendJson(res, 200, { user: currentUser });
    return true;
  }

  if (req.method === "POST" && url === "/api/auth/signup") {
    const ip = req.socket.remoteAddress || "unknown";
    if (isAuthRateLimited(ip)) {
      sendJson(res, 429, { error: "Too many attempts. Please wait a minute." });
      return true;
    }
    const body = await readJsonBody<{
      username?: string;
      password?: string;
      saveRoomId?: string;
    }>(req);

    const created = createUser(body?.username ?? "", body?.password ?? "");
    if ("error" in created) {
      sendJson(res, 400, { error: created.error });
      return true;
    }

    const newToken = createSession(created.id);
    setSessionCookie(req, res, newToken);

    const memorySummary = await persistArchivedRoomForUser(
      hearth,
      created.id,
      created.memorySummary,
      body?.saveRoomId,
    );

    sendJson(res, 201, {
      user: { ...created, memorySummary },
      savedConversation: Boolean(body?.saveRoomId),
    });
    return true;
  }

  if (req.method === "POST" && url === "/api/auth/login") {
    const ip = req.socket.remoteAddress || "unknown";
    if (isAuthRateLimited(ip)) {
      sendJson(res, 429, { error: "Too many attempts. Please wait a minute." });
      return true;
    }
    const body = await readJsonBody<{
      username?: string;
      password?: string;
      saveRoomId?: string;
    }>(req);

    const user = authenticateUser(body?.username ?? "", body?.password ?? "");
    if (!user) {
      sendJson(res, 401, { error: "Invalid username or password." });
      return true;
    }

    const newToken = createSession(user.id);
    setSessionCookie(req, res, newToken);

    const memorySummary = await persistArchivedRoomForUser(
      hearth,
      user.id,
      user.memorySummary,
      body?.saveRoomId,
    );

    sendJson(res, 200, {
      user: { ...user, memorySummary },
      savedConversation: Boolean(body?.saveRoomId),
    });
    return true;
  }

  if (req.method === "POST" && url === "/api/auth/logout") {
    deleteSession(token);
    clearSessionCookie(req, res);
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (req.method === "GET" && url === "/api/memory") {
    if (!currentUser) {
      sendJson(res, 401, { error: "Sign in to view your memory & saved chats." });
      return true;
    }
    const conversations = listUserConversations(currentUser.id);
    sendJson(res, 200, {
      memorySummary: currentUser.memorySummary,
      conversations,
    });
    return true;
  }

  if (req.method === "PUT" && url === "/api/memory/summary") {
    if (!currentUser) {
      sendJson(res, 401, { error: "Unauthorized" });
      return true;
    }
    const body = await readJsonBody<{ memorySummary?: string }>(req);
    const nextSummary =
      typeof body?.memorySummary === "string" ? body.memorySummary.trim() : "";
    updateUserMemorySummary(currentUser.id, nextSummary);
    sendJson(res, 200, { memorySummary: nextSummary });
    return true;
  }

  if (
    req.method === "GET" &&
    url.startsWith("/api/memory/conversations/")
  ) {
    if (!currentUser) {
      sendJson(res, 401, { error: "Unauthorized" });
      return true;
    }
    const conversationId = url.replace("/api/memory/conversations/", "").trim();
    const messages = getConversationMessages(currentUser.id, conversationId);
    if (!messages) {
      sendJson(res, 404, { error: "Conversation not found" });
      return true;
    }
    sendJson(res, 200, { messages });
    return true;
  }

  sendJson(res, 404, { error: "Not found" });
  return true;
}
