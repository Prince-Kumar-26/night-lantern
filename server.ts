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
  durationToBucket,
  getUserBySessionToken,
  recordAnalyticsEvent,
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
import {
  FLEXIBLE_BRIDGE_MS,
  MatchingEngine,
  STRICT_ROLE_MATCHING,
} from "./src/server/matchingEngine";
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
const BASE_HEARTH_FALLBACK_MS = 14_000;
const EXTENDED_HEARTH_FALLBACK_MS = 19_000;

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
  const bridgeTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const waitHintTimers = new Map<string, ReturnType<typeof setTimeout>>();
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
    const bridgeTimer = bridgeTimers.get(socketId);
    if (bridgeTimer) {
      clearTimeout(bridgeTimer);
      bridgeTimers.delete(socketId);
    }
    const hintTimer = waitHintTimers.get(socketId);
    if (hintTimer) {
      clearTimeout(hintTimer);
      waitHintTimers.delete(socketId);
    }
  };

  const getSmartFallbackMs = () =>
    io.engine.clientsCount > 1 || engine.getQueueSnapshot().length > 1
      ? EXTENDED_HEARTH_FALLBACK_MS
      : BASE_HEARTH_FALLBACK_MS;

  const finalizeHumanMatch = (
    room: { roomId: string; users: { socketId: string; role: string; moods: string[] }[] },
    payloads: Record<string, unknown>,
    isFlexibleMatch: boolean,
  ) => {
    for (const user of room.users) {
      clearFallbackTimer(user.socketId);
      const userSocket = io.sockets.sockets.get(user.socketId);
      userSocket?.join(room.roomId);
      io.to(user.socketId).emit("chat:matched", payloads[user.socketId]);
    }
    recordAnalyticsEvent({
      eventType: "match_human",
      role: room.users[0]?.role,
      moods: room.users[0]?.moods,
      meta: isFlexibleMatch ? "flexible_bridge" : "exact_role",
    });
    broadcastQueuePositions();
  };

  const broadcastQueuePositions = (phaseText?: string) => {
    for (const item of engine.getQueueSnapshot()) {
      io.to(item.socketId).emit("queue:status", {
        position: item.position,
        waitingCount: item.waitingCount,
        ...(phaseText ? { phaseText } : {}),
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
      recordAnalyticsEvent({
        eventType: "queue_join",
        role: payload.role,
        moods,
      });

      const result = engine.joinQueue(
        socket.id,
        payload.role,
        moods,
        promptAnswer,
        currentUser?.displayName,
      );

      if (!result.matched) {
        broadcastQueuePositions("Looking for someone awake right now...");

        // Notify active Hearth AI rooms that a live human is waiting
        const queuedEntry = engine.getQueueEntry(socket.id);
        if (queuedEntry) {
          const aiCandidates =
            engine.getEligibleAiRoomsForCandidate(queuedEntry);
          for (const target of aiCandidates) {
            io.to(target.userSocketId).emit(
              "match:human_available",
              target.notice,
            );
          }
        }

        // Flexible bridging window: after 4s, allow connecting across Talker/Mutual/Listener
        if (!STRICT_ROLE_MATCHING) {
          const bridgeTimer = setTimeout(() => {
            bridgeTimers.delete(socket.id);
            const bridged = engine.tryBridgeSocket(socket.id);
            if (bridged) {
              finalizeHumanMatch(
                bridged.room,
                bridged.payloads,
                bridged.isFlexibleMatch,
              );
              return;
            }
            if (engine.getQueueEntry(socket.id)) {
              socket.emit("queue:status", {
                position: 1,
                waitingCount: engine.getQueueSnapshot().length,
                phaseText:
                  "Expanding match across all roles so you can meet someone real...",
              });
            }
          }, FLEXIBLE_BRIDGE_MS);
          bridgeTimers.set(socket.id, bridgeTimer);
        }

        // Smart Wait Window before Hearth fallback for Talker/Mutual
        if (payload.role === "talker" || payload.role === "mutual") {
          const waitMs = getSmartFallbackMs();
          const hintTimer = setTimeout(() => {
            waitHintTimers.delete(socket.id);
            if (engine.getQueueEntry(socket.id)) {
              socket.emit("queue:status", {
                position: 1,
                waitingCount: engine.getQueueSnapshot().length,
                phaseText:
                  "Still checking for someone awake—Hearth is standing by...",
              });
            }
          }, Math.max(8000, waitMs - 5000));
          waitHintTimers.set(socket.id, hintTimer);

          const timer = setTimeout(() => {
            clearFallbackTimer(socket.id);
            const entry = engine.popQueueEntry(socket.id);
            if (!entry) return;

            broadcastQueuePositions();
            const activeUser = getSocketUser();
            const { room, payload: matchPayload } = engine.createAiRoom(entry);
            socket.join(room.roomId);

            recordAnalyticsEvent({
              eventType: "match_hearth",
              role: entry.role,
              moods: entry.moods,
            });

            const session = hearth.createSession({
              roomId: room.roomId,
              userSocketId: socket.id,
              userId: activeUser?.id,
              userHandle: entry.handle,
              userRole: entry.role,
              moods: entry.moods,
              promptAnswer: entry.promptAnswer,
              memorySummary: activeUser?.memorySummary ?? "",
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
          }, waitMs);

          fallbackTimers.set(socket.id, timer);
        }
        return;
      }

      finalizeHumanMatch(result.room, result.payloads, result.isFlexibleMatch);
    });

    socket.on("queue:leave", () => {
      clearFallbackTimer(socket.id);
      const entry = engine.getQueueEntry(socket.id);
      if (engine.leaveQueue(socket.id)) {
        recordAnalyticsEvent({
          eventType: "queue_abandon",
          role: entry?.role,
          moods: entry?.moods,
        });
        broadcastQueuePositions();
      }
    });

    socket.on("chat:handoff_decline", (payload: { roomId?: string }) => {
      const room = engine.getRoomBySocket(socket.id);
      if (!room || !room.isAiCompanion || payload?.roomId !== room.roomId) {
        return;
      }
      engine.markAiHandoffDeclined(room.roomId);
    });

    socket.on("chat:switch_to_human", async (payload: { roomId?: string }) => {
      const room = engine.getRoomBySocket(socket.id);
      if (!room || !room.isAiCompanion || payload?.roomId !== room.roomId) {
        return;
      }
      if (!socketLimiter.allow(`${socket.id}:handoff`, 4, 30_000)) {
        return;
      }

      const switched = engine.switchAiUserToHuman(socket.id);
      if (!switched) {
        socket.emit("chat:handoff_unavailable", {
          reason:
            "They just matched with someone else—you're still right here with Hearth.",
        });
        return;
      }

      clearRoomAiState(switched.oldAiRoomId);
      const oldSession = hearth.archiveAndRemoveSession(switched.oldAiRoomId);
      if (oldSession?.userId && oldSession.fullLog.length > 1) {
        const updated = await hearth.updateMemorySummary(oldSession);
        updateUserMemorySummary(oldSession.userId, updated);
      }
      socket.leave(switched.oldAiRoomId);

      recordAnalyticsEvent({
        eventType: "human_handoff",
        meta: switched.isFlexibleMatch ? "flexible_bridge" : "exact_role",
      });
      finalizeHumanMatch(
        switched.room,
        switched.payloads,
        switched.isFlexibleMatch,
      );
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

        recordAnalyticsEvent({
          eventType: "chat_end",
          durationBucket: durationToBucket(left.durationMs),
          meta: "reported",
        });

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

      recordAnalyticsEvent({
        eventType: "chat_end",
        durationBucket: durationToBucket(left.durationMs),
        meta: isAi ? "hearth" : "human",
      });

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
      const queuedEntry = engine.getQueueEntry(socket.id);
      if (engine.leaveQueue(socket.id)) {
        recordAnalyticsEvent({
          eventType: "queue_abandon",
          role: queuedEntry?.role,
          moods: queuedEntry?.moods,
        });
        broadcastQueuePositions();
      }

      const room = engine.getRoomBySocket(socket.id);
      const isAi = Boolean(room?.isAiCompanion);
      const left = engine.leaveRoom(socket.id);
      if (!left) return;

      recordAnalyticsEvent({
        eventType: "chat_end",
        durationBucket: durationToBucket(left.durationMs),
        meta: isAi ? "hearth" : "human",
      });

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
