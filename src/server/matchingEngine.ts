import { randomUUID } from "node:crypto";
import type { IntentRole, MatchPayload } from "../lib/types";

export interface QueueEntry {
  socketId: string;
  handle: string;
  role: IntentRole;
  moods: string[];
  promptAnswer: string;
  joinedAt: number;
}

export interface ActiveRoom {
  roomId: string;
  users: [QueueEntry, QueueEntry];
  createdAt: number;
  isAiCompanion?: boolean;
}

const ADJECTIVES = [
  "Quiet",
  "Calm",
  "Gentle",
  "Soft",
  "Night",
  "Warm",
  "Still",
  "Kind",
  "Moonlit",
  "Starry",
];

const NOUNS = [
  "Owl",
  "Lantern",
  "River",
  "Breeze",
  "Harbor",
  "Pine",
  "Cloud",
  "Meadow",
  "Echo",
  "Horizon",
];

export function generateAnonymousHandle(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${adj}${noun}-${num}`;
}

function isCompatibleRole(a: IntentRole, b: IntentRole): boolean {
  if (a === "talker" && b === "listener") return true;
  if (a === "listener" && b === "talker") return true;
  if (a === "mutual" && b === "mutual") return true;
  return false;
}

function getSharedMoods(a: string[], b: string[]): string[] {
  const setB = new Set(b);
  return a.filter((mood) => setB.has(mood));
}

export class MatchingEngine {
  private queue: QueueEntry[] = [];
  private rooms = new Map<string, ActiveRoom>();
  private socketToRoom = new Map<string, string>();
  private blockedPairs = new Set<string>();

  private pairKey(a: string, b: string): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }

  blockPair(socketA: string, socketB: string): void {
    if (!socketA || !socketB) return;
    this.blockedPairs.add(this.pairKey(socketA, socketB));
  }

  private isBlockedPair(socketA: string, socketB: string): boolean {
    return this.blockedPairs.has(this.pairKey(socketA, socketB));
  }

  joinQueue(
    socketId: string,
    role: IntentRole,
    moods: string[],
    promptAnswer: string,
    preferredHandle?: string,
  ):
    | {
        matched: true;
        room: ActiveRoom;
        payloads: Record<string, MatchPayload>;
      }
    | { matched: false; position: number; waitingCount: number } {
    // Ensure socket is not already queued or in a room
    this.leaveQueue(socketId);

    const cleanHandle = preferredHandle?.trim().slice(0, 24);
    const entry: QueueEntry = {
      socketId,
      handle: cleanHandle || generateAnonymousHandle(),
      role,
      moods: moods.slice(0, 3),
      promptAnswer: promptAnswer.trim().slice(0, 160),
      joinedAt: Date.now(),
    };

    const matchIndex = this.findBestMatchIndex(entry);
    if (matchIndex === -1) {
      this.queue.push(entry);
      return {
        matched: false,
        position: this.queue.length,
        waitingCount: this.queue.length,
      };
    }

    const [partner] = this.queue.splice(matchIndex, 1);
    const roomId = randomUUID();
    const room: ActiveRoom = {
      roomId,
      users: [partner, entry],
      createdAt: Date.now(),
    };

    this.rooms.set(roomId, room);
    this.socketToRoom.set(partner.socketId, roomId);
    this.socketToRoom.set(entry.socketId, roomId);

    const sharedMoods = getSharedMoods(partner.moods, entry.moods);

    const payloads: Record<string, MatchPayload> = {
      [partner.socketId]: {
        roomId,
        myHandle: partner.handle,
        partnerHandle: entry.handle,
        partnerRole: entry.role,
        sharedMoods,
        partnerPrompt: entry.promptAnswer,
      },
      [entry.socketId]: {
        roomId,
        myHandle: entry.handle,
        partnerHandle: partner.handle,
        partnerRole: partner.role,
        sharedMoods,
        partnerPrompt: partner.promptAnswer,
      },
    };

    return { matched: true, room, payloads };
  }

  private findBestMatchIndex(incoming: QueueEntry): number {
    let bestIndex = -1;
    let bestScore = -1;

    for (let i = 0; i < this.queue.length; i++) {
      const candidate = this.queue[i];
      if (candidate.socketId === incoming.socketId) continue;
      if (this.isBlockedPair(incoming.socketId, candidate.socketId)) continue;
      if (!isCompatibleRole(incoming.role, candidate.role)) continue;

      const sharedCount = getSharedMoods(
        incoming.moods,
        candidate.moods,
      ).length;
      // Score prioritizes shared moods, then longer wait time (older joinedAt)
      const waitSeconds = Math.floor((Date.now() - candidate.joinedAt) / 1000);
      const score = sharedCount * 1000 + Math.min(waitSeconds, 999);

      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }

    return bestIndex;
  }

  leaveQueue(socketId: string): boolean {
    const before = this.queue.length;
    this.queue = this.queue.filter((entry) => entry.socketId !== socketId);
    return this.queue.length !== before;
  }

  popQueueEntry(socketId: string): QueueEntry | null {
    const idx = this.queue.findIndex((entry) => entry.socketId === socketId);
    if (idx === -1) return null;
    const [entry] = this.queue.splice(idx, 1);
    return entry;
  }

  createAiRoom(entry: QueueEntry): {
    room: ActiveRoom;
    payload: MatchPayload;
  } {
    const roomId = randomUUID();
    const hearthEntry: QueueEntry = {
      socketId: `hearth:${roomId}`,
      handle: "Hearth",
      role: "listener",
      moods: entry.moods,
      promptAnswer: "",
      joinedAt: Date.now(),
    };

    const room: ActiveRoom = {
      roomId,
      users: [entry, hearthEntry],
      createdAt: Date.now(),
      isAiCompanion: true,
    };

    this.rooms.set(roomId, room);
    this.socketToRoom.set(entry.socketId, roomId);

    return {
      room,
      payload: {
        roomId,
        myHandle: entry.handle,
        partnerHandle: "Hearth",
        partnerRole: "listener",
        sharedMoods: entry.moods,
        partnerPrompt: "",
        isAiCompanion: true,
      },
    };
  }

  getQueueSnapshot(): { socketId: string; position: number; waitingCount: number }[] {
    const waitingCount = this.queue.length;
    return this.queue.map((entry, idx) => ({
      socketId: entry.socketId,
      position: idx + 1,
      waitingCount,
    }));
  }

  getRoomBySocket(socketId: string): ActiveRoom | undefined {
    const roomId = this.socketToRoom.get(socketId);
    if (!roomId) return undefined;
    return this.rooms.get(roomId);
  }

  renameUserInRoom(
    socketId: string,
    newHandle: string,
  ): {
    roomId: string;
    oldHandle: string;
    newHandle: string;
    isAiCompanion: boolean;
  } | null {
    const room = this.getRoomBySocket(socketId);
    if (!room) return null;

    const user = room.users.find((u) => u.socketId === socketId);
    if (!user) return null;

    const clean = newHandle.trim().slice(0, 24);
    if (clean.length < 2 || clean === user.handle) return null;

    const oldHandle = user.handle;
    user.handle = clean;

    return {
      roomId: room.roomId,
      oldHandle,
      newHandle: clean,
      isAiCompanion: Boolean(room.isAiCompanion),
    };
  }

  leaveRoom(socketId: string): {
    roomId: string;
    partnerSocketId: string;
    durationMs: number;
  } | null {
    const roomId = this.socketToRoom.get(socketId);
    if (!roomId) return null;

    const room = this.rooms.get(roomId);
    this.socketToRoom.delete(socketId);

    if (!room) return null;

    const partner = room.users.find((u) => u.socketId !== socketId);
    if (partner) {
      this.socketToRoom.delete(partner.socketId);
    }
    this.rooms.delete(roomId);

    return {
      roomId,
      partnerSocketId: partner?.socketId ?? "",
      durationMs: Date.now() - room.createdAt,
    };
  }
}
