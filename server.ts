import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import next from "next";
import type { Socket } from "socket.io";
import { Server as SocketIOServer } from "socket.io";
import { MAX_MESSAGE_LENGTH } from "./src/lib/constants";
import type { QueueJoinPayload } from "./src/lib/types";
import {
  handleApiRequest,
  isHttpsRequest,
  parseCookies,
} from "./src/server/apiRouter";
import {
  appendHearthMessage,
  getUserBySessionToken,
  updateUserDisplayName,
  updateUserMemorySummary,
} from "./src/server/db";
import {
  HearthAgentManager,
  type HearthSession,
  buildInitialThinkingStatus,
  buildReplyThinkingStatus,
  computeTypingDelayMs,
  getGeminiApiKeys,
  getGroqApiKeys,
} from "./src/server/hearthAgent";

// Load .env.local / .env when running custom server via tsx
for (const envFile of [".env.local", ".env"]) {
  if (existsSync(envFile) && typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile(envFile);
    } catch {
      // ignore
    }
  }
}
import { MatchingEngine } from "./src/server/matchingEngine";
import {
  CRISIS_RESOURCES,
  SkipCooldownTracker,
  SlidingWindowRateLimiter,
  checkAbusiveContent,
  detectCrisisSignal,
} from "./src/server/safety";

const dev = process.env.NODE_ENV !== "production";
const bindHost = process.env.BIND_HOST || (dev ? "localhost" : undefined);
const port = Number.parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname: bindHost ?? "0.0.0.0", port });
const handle = app.getRequestHandler();

const VALID_ROLES = new Set(["talker", "mutual", "listener"]);
const HEARTH_FALLBACK_MS = 9000;

const CSP_HEADER = [
  "default-src 'self'",
  dev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  dev
    ? "connect-src 'self' ws: wss:"
    : "connect-src 'self' wss: https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

function buildHearthTitle(session: HearthSession): string {
  return (
    session.promptAnswer ||
    (session.moods.length > 0
      ? `Hearth · ${session.moods.join(", ")}`
      : "Late-night chat with Hearth")
  );
}

app.prepare().then(() => {
  const engine = new MatchingEngine();
  const cooldowns = new SkipCooldownTracker();
  const socketLimiter = new SlidingWindowRateLimiter();
  const hearth = new HearthAgentManager();
  const fallbackTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const roomAiTimers = new Map<string, Set<ReturnType<typeof setTimeout>>>();
  const aiReplyInFlight = new Set<string>();
  const pendingAiText = new Map<string, string>();

  const scheduleRoomTimer = (
    roomId: string,
    fn: () => void,
    delayMs: number,
  ) => {
    let timers = roomAiTimers.get(roomId);
    if (!timers) {
      timers = new Set();
      roomAiTimers.set(roomId, timers);
    }
    const timer = setTimeout(() => {
      timers?.delete(timer);
      fn();
    }, delayMs);
    timers.add(timer);
  };

  const clearRoomAiState = (roomId: string) => {
    const timers = roomAiTimers.get(roomId);
    if (timers) {
      for (const timer of timers) {
        clearTimeout(timer);
      }
      roomAiTimers.delete(roomId);
    }
    aiReplyInFlight.delete(roomId);
    pendingAiText.delete(roomId);
  };

  const httpServer = createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    );
    res.setHeader("Content-Security-Policy", CSP_HEADER);
    if (isHttpsRequest(req)) {
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains",
      );
    }

    try {
      const handled = await handleApiRequest(req, res, hearth);
      if (handled) return;
      handle(req, res);
    } catch (err) {
      console.error("[http] error:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end("Internal Server Error");
      }
    }
  });

  const io = new SocketIOServer(httpServer, {
    path: "/socket.io",
    maxHttpBufferSize: 64 * 1024,
    cors: {
      origin: dev ? "*" : process.env.APP_ORIGIN || false,
    },
  });

  const clearFallbackTimer = (socketId: string) => {
    const timer = fallbackTimers.get(socketId);
    if (timer) {
      clearTimeout(timer);
      fallbackTimers.delete(socketId);
    }
  };

  const broadcastQueuePositions = () => {
    for (const item of engine.getQueueSnapshot()) {
      io.to(item.socketId).emit("queue:status", {
        position: item.position,
        waitingCount: item.waitingCount,
      });
    }
  };

  const triggerHearthReply = async (
    socket: Socket,
    roomId: string,
    text: string,
  ) => {
    if (aiReplyInFlight.has(roomId)) {
      pendingAiText.set(roomId, text);
      return;
    }

    aiReplyInFlight.add(roomId);
    const session = hearth.getSession(roomId);
    if (!session) {
      aiReplyInFlight.delete(roomId);
      return;
    }

    const thinkingStatus = buildReplyThinkingStatus(text, session.turnCount);
    socket.emit("chat:typing", {
      isTyping: false,
      statusText: thinkingStatus,
    });

    const startedAt = Date.now();
    const reply = await hearth.generateReply(roomId, text);
    if (!engine.getRoomBySocket(socket.id) || !hearth.getSession(roomId)) {
      clearRoomAiState(roomId);
      return;
    }

    const thinkingRemainingMs = Math.max(0, 1400 - (Date.now() - startedAt));
    const typingDurationMs = reply ? computeTypingDelayMs(reply) : 2000;

    scheduleRoomTimer(
      roomId,
      () => {
        if (!engine.getRoomBySocket(socket.id) || !hearth.getSession(roomId)) {
          clearRoomAiState(roomId);
          return;
        }
        socket.emit("chat:typing", { isTyping: true, statusText: null });

        scheduleRoomTimer(
          roomId,
          async () => {
            if (
              !engine.getRoomBySocket(socket.id) ||
              !hearth.getSession(roomId)
            ) {
              clearRoomAiState(roomId);
              return;
            }
            socket.emit("chat:typing", { isTyping: false, statusText: null });
            if (reply) {
              const replyTs = Date.now();
              hearth.recordMessage(roomId, "hearth", reply, replyTs);

              if (session.userId) {
                appendHearthMessage({
                  conversationId: roomId,
                  userId: session.userId,
                  title: buildHearthTitle(session),
                  moods: session.moods,
                  sender: "hearth",
                  text: reply,
                  timestamp: replyTs,
                });
              }

              socket.emit("chat:message", {
                id: randomUUID(),
                senderHandle: "Hearth",
                text: reply,
                timestamp: replyTs,
              });

              if (session.userId && session.turnCount % 2 === 0) {
                const updated = await hearth.updateMemorySummary(session);
                updateUserMemorySummary(session.userId, updated);
              }
            }

            aiReplyInFlight.delete(roomId);
            const queuedText = pendingAiText.get(roomId);
            if (queuedText && engine.getRoomBySocket(socket.id)) {
              pendingAiText.delete(roomId);
              void triggerHearthReply(socket, roomId, queuedText);
            }
          },
          typingDurationMs,
        );
      },
      thinkingRemainingMs,
    );
  };

  io.on("connection", (socket) => {
    console.log(`[socket] connected: ${socket.id}`);

    const getSocketUser = () => {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      return getUserBySessionToken(cookies.nl_session);
    };

    socket.on("queue:join", (payload: QueueJoinPayload) => {
      if (!payload || !VALID_ROLES.has(payload.role)) return;
      if (!socketLimiter.allow(`${socket.id}:queue`, 6, 30_000)) {
        socket.emit("safety:message_blocked", {
          reason: "Please wait a moment before joining the queue again.",
        });
        return;
      }

      clearFallbackTimer(socket.id);

      const remainingSeconds = cooldowns.getRemainingCooldownSeconds(socket.id);
      if (remainingSeconds > 0) {
        socket.emit("queue:cooldown", { remainingSeconds });
        return;
      }

      const moods = Array.isArray(payload.moods)
        ? payload.moods.filter((m): m is string => typeof m === "string")
        : [];
      const promptAnswer =
        typeof payload.promptAnswer === "string" ? payload.promptAnswer : "";

      const blockReason = checkAbusiveContent(promptAnswer);
      if (blockReason) {
        socket.emit("safety:message_blocked", { reason: blockReason });
        return;
      }

      const currentUser = getSocketUser();
      const result = engine.joinQueue(
        socket.id,
        payload.role,
        moods,
        promptAnswer,
        currentUser?.displayName,
      );

      if (!result.matched) {
        broadcastQueuePositions();

        // After 9s with no human match, pair Talker/Mutual with Hearth
        if (payload.role === "talker" || payload.role === "mutual") {
          const timer = setTimeout(() => {
            fallbackTimers.delete(socket.id);
            const entry = engine.popQueueEntry(socket.id);
            if (!entry) return;

            broadcastQueuePositions();
            const currentUser = getSocketUser();
            const { room, payload: matchPayload } = engine.createAiRoom(entry);
            socket.join(room.roomId);

            const session = hearth.createSession({
              roomId: room.roomId,
              userSocketId: socket.id,
              userId: currentUser?.id,
              userHandle: entry.handle,
              userRole: entry.role,
              moods: entry.moods,
              promptAnswer: entry.promptAnswer,
              memorySummary: currentUser?.memorySummary ?? "",
            });

            socket.emit("chat:matched", matchPayload);

            // Show contextual thinking status for 2s, then typing indicator for 3s
            const greeting = hearth.buildOpeningGreeting(session);
            const initialStatus = buildInitialThinkingStatus(session);
            socket.emit("chat:typing", {
              isTyping: false,
              statusText: initialStatus,
            });

            scheduleRoomTimer(
              room.roomId,
              () => {
                if (!engine.getRoomBySocket(socket.id)) return;
                socket.emit("chat:typing", { isTyping: true, statusText: null });

                scheduleRoomTimer(
                  room.roomId,
                  () => {
                    if (!engine.getRoomBySocket(socket.id)) return;
                    const ts = Date.now();
                    hearth.recordMessage(room.roomId, "hearth", greeting, ts);

                    if (session.userId) {
                      appendHearthMessage({
                        conversationId: room.roomId,
                        userId: session.userId,
                        title: buildHearthTitle(session),
                        moods: session.moods,
                        sender: "hearth",
                        text: greeting,
                        timestamp: ts,
                      });
                    }

                    socket.emit("chat:typing", {
                      isTyping: false,
                      statusText: null,
                    });
                    socket.emit("chat:message", {
                      id: randomUUID(),
                      senderHandle: "Hearth",
                      text: greeting,
                      timestamp: ts,
                    });
                  },
                  3000,
                );
              },
              2000,
            );
          }, HEARTH_FALLBACK_MS);

          fallbackTimers.set(socket.id, timer);
        }
        return;
      }

      const { room, payloads } = result;
      for (const user of room.users) {
        clearFallbackTimer(user.socketId);
        const userSocket = io.sockets.sockets.get(user.socketId);
        userSocket?.join(room.roomId);
        io.to(user.socketId).emit("chat:matched", payloads[user.socketId]);
      }

      broadcastQueuePositions();
    });

    socket.on("queue:leave", () => {
      clearFallbackTimer(socket.id);
      if (engine.leaveQueue(socket.id)) {
        broadcastQueuePositions();
      }
    });

    socket.on(
      "chat:message",
      async (payload: { roomId?: string; text?: string }) => {
        const room = engine.getRoomBySocket(socket.id);
        if (!room || payload?.roomId !== room.roomId) return;

        if (!socketLimiter.allow(`${socket.id}:message`, 10, 15_000)) {
          socket.emit("safety:message_blocked", {
            reason: "You are sending messages too quickly—please slow down a bit.",
          });
          return;
        }

        const text =
          typeof payload.text === "string"
            ? payload.text.trim().slice(0, MAX_MESSAGE_LENGTH)
            : "";
        if (!text) return;

        const blockReason = checkAbusiveContent(text);
        if (blockReason) {
          socket.emit("safety:message_blocked", { reason: blockReason });
          return;
        }

        const sender = room.users.find((u) => u.socketId === socket.id);
        if (!sender) return;

        const userTs = Date.now();
        io.to(room.roomId).emit("chat:message", {
          id: randomUUID(),
          senderHandle: sender.handle,
          text,
          timestamp: userTs,
        });

        if (detectCrisisSignal(text)) {
          io.to(room.roomId).emit("safety:crisis_resources", {
            resources: CRISIS_RESOURCES,
          });
        }

        if (room.isAiCompanion) {
          const session = hearth.getSession(room.roomId);
          hearth.recordMessage(room.roomId, "user", text, userTs);

          if (session?.userId) {
            appendHearthMessage({
              conversationId: room.roomId,
              userId: session.userId,
              title: buildHearthTitle(session),
              moods: session.moods,
              sender: "user",
              text,
              timestamp: userTs,
            });
          }

          void triggerHearthReply(socket, room.roomId, text);
        }
      },
    );

    socket.on(
      "chat:typing",
      (payload: { roomId?: string; isTyping?: boolean }) => {
        const room = engine.getRoomBySocket(socket.id);
        if (!room || payload?.roomId !== room.roomId || room.isAiCompanion) {
          return;
        }
        if (!socketLimiter.allow(`${socket.id}:typing`, 30, 10_000)) {
          return;
        }

        socket.to(room.roomId).emit("chat:typing", {
          isTyping: Boolean(payload.isTyping),
        });
      },
    );

    socket.on(
      "chat:rename",
      (payload: { roomId?: string; newHandle?: string }) => {
        const room = engine.getRoomBySocket(socket.id);
        if (!room || payload?.roomId !== room.roomId) return;
        if (!socketLimiter.allow(`${socket.id}:rename`, 5, 60_000)) {
          socket.emit("safety:message_blocked", {
            reason: "Too many name changes—please wait a moment.",
          });
          return;
        }

        const rawName =
          typeof payload.newHandle === "string" ? payload.newHandle.trim() : "";
        if (rawName.length < 2) return;

        const blockReason = checkAbusiveContent(rawName);
        if (blockReason) {
          socket.emit("safety:message_blocked", { reason: blockReason });
          return;
        }

        const renamed = engine.renameUserInRoom(socket.id, rawName);
        if (!renamed) return;

        if (renamed.isAiCompanion) {
          const session = hearth.getSession(renamed.roomId);
          if (session) {
            session.userHandle = renamed.newHandle;
          }
        }

        const currentUser = getSocketUser();
        if (currentUser) {
          updateUserDisplayName(currentUser.id, renamed.newHandle);
        }

        io.to(renamed.roomId).emit("chat:renamed", {
          oldHandle: renamed.oldHandle,
          newHandle: renamed.newHandle,
        });
      },
    );

    socket.on(
      "chat:report",
      (payload: { roomId?: string; reason?: string }) => {
        const room = engine.getRoomBySocket(socket.id);
        if (!room || payload?.roomId !== room.roomId || room.isAiCompanion) {
          return;
        }

        const reason =
          typeof payload.reason === "string"
            ? payload.reason.trim().slice(0, 120)
            : "Unspecified";

        const left = engine.leaveRoom(socket.id);
        if (!left) return;

        if (left.partnerSocketId) {
          engine.blockPair(socket.id, left.partnerSocketId);
          const partnerSocket = io.sockets.sockets.get(left.partnerSocketId);
          partnerSocket?.leave(left.roomId);
          io.to(left.partnerSocketId).emit("chat:partner_left", {
            reason: "The conversation was ended.",
          });
        }

        socket.leave(left.roomId);
        console.warn(
          `[safety:report] room=${left.roomId} reason="${reason}" durationMs=${left.durationMs}`,
        );
      },
    );

    socket.on("chat:leave", async () => {
      const room = engine.getRoomBySocket(socket.id);
      const isAi = Boolean(room?.isAiCompanion);
      const left = engine.leaveRoom(socket.id);
      if (!left) return;

      if (isAi) {
        clearRoomAiState(left.roomId);
        const session = hearth.archiveAndRemoveSession(left.roomId);
        if (session?.userId && session.fullLog.length > 1) {
          const updated = await hearth.updateMemorySummary(session);
          updateUserMemorySummary(session.userId, updated);
        }
        socket.leave(left.roomId);
        return;
      }

      cooldowns.recordChatExit(socket.id, left.durationMs, true);
      socket.leave(left.roomId);
      if (left.partnerSocketId) {
        const partnerSocket = io.sockets.sockets.get(left.partnerSocketId);
        partnerSocket?.leave(left.roomId);
        io.to(left.partnerSocketId).emit("chat:partner_left", {
          reason: "Your partner ended the conversation.",
        });
      }
    });

    socket.on("disconnect", async (reason) => {
      console.log(`[socket] disconnected: ${socket.id} (${reason})`);

      clearFallbackTimer(socket.id);
      cooldowns.clear(socket.id);
      socketLimiter.clearPrefix(`${socket.id}:`);
      if (engine.leaveQueue(socket.id)) {
        broadcastQueuePositions();
      }

      const room = engine.getRoomBySocket(socket.id);
      const isAi = Boolean(room?.isAiCompanion);
      const left = engine.leaveRoom(socket.id);
      if (!left) return;

      if (isAi) {
        clearRoomAiState(left.roomId);
        const session = hearth.archiveAndRemoveSession(left.roomId);
        if (session?.userId && session.fullLog.length > 1) {
          const updated = await hearth.updateMemorySummary(session);
          updateUserMemorySummary(session.userId, updated);
        }
        return;
      }

      if (left.partnerSocketId) {
        const partnerSocket = io.sockets.sockets.get(left.partnerSocketId);
        partnerSocket?.leave(left.roomId);
        io.to(left.partnerSocketId).emit("chat:partner_left", {
          reason: "Your partner disconnected.",
        });
      }
    });
  });

  const onReady = () => {
    const groqCount = getGroqApiKeys().length;
    const geminiCount = getGeminiApiKeys().length;
    const provider =
      groqCount > 0 || geminiCount > 0
        ? `Tier 1 active (${groqCount} Groq key${groqCount === 1 ? "" : "s"}, ${geminiCount} Gemini key${geminiCount === 1 ? "" : "s"})`
        : "Local fallback (Tier 3 - no API keys found)";
    console.log(
      `> NightLantern ready on http://${bindHost ?? "0.0.0.0"}:${port}`,
    );
    console.log(`> Hearth LLM provider: ${provider}`);
  };

  if (bindHost) {
    httpServer.listen(port, bindHost, onReady);
  } else {
    httpServer.listen(port, onReady);
  }
});
