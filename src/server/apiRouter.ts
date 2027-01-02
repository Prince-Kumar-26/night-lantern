import { timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import {
  authenticateUser,
  createSession,
  createUser,
  deleteSession,
  getAdminDbSnapshot,
  getAnalyticsFunnelSummary,
  getConversationMessages,
  getUserBySessionToken,
  listFeedback,
  listUserConversations,
  recordAnalyticsEvent,
  saveFeedback,
  saveHearthConversation,
  updateUserMemorySummary,
} from "./db";
import type { HearthAgentManager } from "./hearthAgent";
import { SlidingWindowRateLimiter } from "./safety";

const COOKIE_NAME = "nl_session";

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

/** Resolves the real visitor IP behind Cloudflare / Railway proxies. */
export function getClientIp(req: IncomingMessage): string {
  const cfIp = req.headers["cf-connecting-ip"];
  if (typeof cfIp === "string" && cfIp.trim()) {
    return cfIp.split(",")[0].trim();
  }
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

export function isHttpsRequest(req: IncomingMessage): boolean {
  const proto = req.headers["x-forwarded-proto"];
  if (typeof proto === "string") {
    return proto.split(",")[0].trim().toLowerCase() === "https";
  }
  const cfVisitor = req.headers["cf-visitor"];
  if (typeof cfVisitor === "string" && cfVisitor.includes('"https"')) {
    return true;
  }
  return Boolean((req.socket as { encrypted?: boolean } | undefined)?.encrypted);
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

function pruneAuthAttempts(now: number): void {
  if (authAttempts.size < 250) return;
  for (const [key, entry] of authAttempts.entries()) {
    if (now > entry.resetAt) {
      authAttempts.delete(key);
    }
  }
}

function isAuthRateLimited(ip: string): boolean {
  const now = Date.now();
  pruneAuthAttempts(now);
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > AUTH_MAX_ATTEMPTS;
}

type JsonBodyResult<T> =
  | { status: "ok"; data: T }
  | { status: "too_large" }
  | { status: "invalid" };

async function readJsonBody<T>(req: IncomingMessage): Promise<JsonBodyResult<T>> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_BODY_BYTES) {
      return { status: "too_large" };
    }
    chunks.push(buf);
  }
  if (chunks.length === 0) return { status: "invalid" };
  try {
    return {
      status: "ok",
      data: JSON.parse(Buffer.concat(chunks).toString("utf8")) as T,
    };
  } catch {
    return { status: "invalid" };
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

const ALLOWED_CLIENT_EVENTS = new Set(["landing_view", "lantern_card"] as const);
const ALLOWED_FEEDBACK_RATINGS = new Set(["helped", "okay", "needs_work"]);
const ALLOWED_FEEDBACK_CATEGORIES = new Set([
  "idea",
  "bug",
  "hearth",
  "design",
  "post_chat",
  "general",
]);
const apiLimiter = new SlidingWindowRateLimiter();
const ADMIN_MAX_FAILURES = 2;
const ADMIN_LOCKOUT_MS = 15 * 60 * 1000;
const adminAuthState = new Map<
  string,
  { failures: number; lockedUntil: number; lastSeen: number }
>();

function pruneAdminAuthState(now: number): void {
  if (adminAuthState.size < 250) return;
  for (const [ip, entry] of adminAuthState.entries()) {
    if (now > entry.lockedUntil && now - entry.lastSeen > ADMIN_LOCKOUT_MS) {
      adminAuthState.delete(ip);
    }
  }
}

function getAdminLockRemainingSeconds(ip: string, now: number): number {
  pruneAdminAuthState(now);
  const entry = adminAuthState.get(ip);
  if (!entry || entry.lockedUntil <= now) return 0;
  return Math.ceil((entry.lockedUntil - now) / 1000);
}

function recordAdminFailure(ip: string, now: number): {
  locked: boolean;
  retryAfterSeconds: number;
} {
  const prev = adminAuthState.get(ip);
  const failures = (prev && now - prev.lastSeen <= ADMIN_LOCKOUT_MS ? prev.failures : 0) + 1;
  if (failures >= ADMIN_MAX_FAILURES) {
    adminAuthState.set(ip, {
      failures: 0,
      lockedUntil: now + ADMIN_LOCKOUT_MS,
      lastSeen: now,
    });
    return { locked: true, retryAfterSeconds: Math.ceil(ADMIN_LOCKOUT_MS / 1000) };
  }
  adminAuthState.set(ip, { failures, lockedUntil: 0, lastSeen: now });
  return { locked: false, retryAfterSeconds: 0 };
}

function isValidAdminSecret(provided: string | undefined): boolean {
  const configured = process.env.ADMIN_SECRET?.trim();
  if (!configured || !provided) return false;
  const a = Buffer.from(configured);
  const b = Buffer.from(provided.trim());
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function getBearerOrHeaderSecret(req: IncomingMessage): string | undefined {
  const custom = req.headers["x-admin-secret"];
  if (typeof custom === "string" && custom.trim()) {
    return custom.trim();
  }
  const auth = req.headers.authorization;
  if (typeof auth === "string" && auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return undefined;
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

  if (req.method === "POST" && url === "/api/analytics") {
    const ip = getClientIp(req);
    if (!apiLimiter.allow(`analytics:${ip}`, 60, 60_000)) {
      sendJson(res, 429, { error: "Rate limit exceeded." });
      return true;
    }
    const parsed = await readJsonBody<{
      eventType?: string;
      moods?: string[];
      meta?: string;
    }>(req);
    if (parsed.status === "too_large") {
      sendJson(res, 413, { error: "Payload too large." });
      return true;
    }
    if (
      parsed.status !== "ok" ||
      !parsed.data.eventType ||
      !ALLOWED_CLIENT_EVENTS.has(
        parsed.data.eventType as "landing_view" | "lantern_card",
      )
    ) {
      sendJson(res, 400, { error: "Invalid analytics event." });
      return true;
    }

    const moods = Array.isArray(parsed.data.moods)
      ? parsed.data.moods.filter((m): m is string => typeof m === "string")
      : [];
    recordAnalyticsEvent({
      eventType: parsed.data.eventType as "landing_view" | "lantern_card",
      moods,
      meta: typeof parsed.data.meta === "string" ? parsed.data.meta : null,
    });
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (req.method === "POST" && url === "/api/feedback") {
    const ip = getClientIp(req);
    if (!apiLimiter.allow(`feedback:${ip}`, 8, 60_000)) {
      sendJson(res, 429, {
        error: "Too many feedback submissions. Please wait a minute.",
      });
      return true;
    }
    const parsed = await readJsonBody<{
      rating?: string | null;
      category?: string;
      message?: string;
      pageContext?: string;
    }>(req);
    if (parsed.status === "too_large") {
      sendJson(res, 413, { error: "Feedback is too long." });
      return true;
    }
    if (parsed.status !== "ok") {
      sendJson(res, 400, { error: "Invalid request body." });
      return true;
    }

    const rating =
      typeof parsed.data.rating === "string" &&
      ALLOWED_FEEDBACK_RATINGS.has(parsed.data.rating)
        ? parsed.data.rating
        : null;
    const category =
      typeof parsed.data.category === "string" &&
      ALLOWED_FEEDBACK_CATEGORIES.has(parsed.data.category)
        ? parsed.data.category
        : "general";
    const message =
      typeof parsed.data.message === "string" ? parsed.data.message.trim() : "";

    if (!rating && message.length < 3) {
      sendJson(res, 400, {
        error: "Please select a rating or write at least 3 characters.",
      });
      return true;
    }

    const saved = saveFeedback({
      rating,
      category,
      message,
      pageContext:
        typeof parsed.data.pageContext === "string"
          ? parsed.data.pageContext
          : "/",
    });
    recordAnalyticsEvent({
      eventType: "feedback_submit",
      meta: rating ? `${category}:${rating}` : category,
    });
    sendJson(res, 201, { ok: true, id: saved.id });
    return true;
  }

  if (req.method === "GET" && url === "/api/admin/overview") {
    if (!process.env.ADMIN_SECRET?.trim()) {
      sendJson(res, 503, {
        error:
          "ADMIN_SECRET is not configured yet. Add ADMIN_SECRET in your Railway / .env.local variables to unlock Creator Insights.",
      });
      return true;
    }
    const now = Date.now();
    const ip = getClientIp(req);
    const remainingLockSec = getAdminLockRemainingSeconds(ip, now);
    if (remainingLockSec > 0) {
      res.setHeader("Retry-After", String(remainingLockSec));
      sendJson(res, 429, {
        error: `Too many failed attempts. Locked for ${Math.ceil(remainingLockSec / 60)} minute(s).`,
      });
      return true;
    }

    const provided = getBearerOrHeaderSecret(req);
    if (!isValidAdminSecret(provided)) {
      const strike = recordAdminFailure(ip, now);
      if (strike.locked) {
        res.setHeader("Retry-After", String(strike.retryAfterSeconds));
        sendJson(res, 429, {
          error:
            "Too many failed attempts (2/2). Admin access locked for 15 minutes.",
        });
        return true;
      }
      sendJson(res, 401, {
        error:
          "Invalid admin key. 1 attempt remaining before a 15-minute lockout.",
      });
      return true;
    }

    adminAuthState.delete(ip);
    sendJson(res, 200, {
      funnel: getAnalyticsFunnelSummary(),
      feedback: listFeedback(50),
      db: getAdminDbSnapshot(),
    });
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
    const ip = getClientIp(req);
    if (isAuthRateLimited(ip)) {
      sendJson(res, 429, { error: "Too many attempts. Please wait a minute." });
      return true;
    }
    const parsed = await readJsonBody<{
      username?: string;
      password?: string;
      saveRoomId?: string;
    }>(req);
    if (parsed.status === "too_large") {
      sendJson(res, 413, { error: "Request payload too large." });
      return true;
    }
    const body = parsed.status === "ok" ? parsed.data : null;

    const created = createUser(body?.username ?? "", body?.password ?? "");
    if ("error" in created) {
      sendJson(res, 400, { error: created.error });
      return true;
    }

    const newToken = createSession(created.id);
    setSessionCookie(req, res, newToken);
    recordAnalyticsEvent({
      eventType: "signup",
      meta: body?.saveRoomId ? "post_chat_save" : "direct",
    });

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
    const ip = getClientIp(req);
    if (isAuthRateLimited(ip)) {
      sendJson(res, 429, { error: "Too many attempts. Please wait a minute." });
      return true;
    }
    const parsed = await readJsonBody<{
      username?: string;
      password?: string;
      saveRoomId?: string;
    }>(req);
    if (parsed.status === "too_large") {
      sendJson(res, 413, { error: "Request payload too large." });
      return true;
    }
    const body = parsed.status === "ok" ? parsed.data : null;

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
    const parsed = await readJsonBody<{ memorySummary?: string }>(req);
    if (parsed.status === "too_large") {
      sendJson(res, 413, { error: "Memory summary is too large." });
      return true;
    }
    if (parsed.status !== "ok") {
      sendJson(res, 400, { error: "Invalid request body." });
      return true;
    }
    const nextSummary =
      typeof parsed.data.memorySummary === "string"
        ? parsed.data.memorySummary.trim()
        : "";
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
