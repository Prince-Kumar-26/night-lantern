import { randomUUID } from "node:crypto";
import type {
  HumanAvailablePayload,
  IntentRole,
  MatchPayload,
} from "../lib/types";

/**
 * Early-stage growth switch:
 * - false (default): Prefer exact role pairs, then allow any roles to bridge after 4s.
 * - true: Strictly isolate Talker<->Listener and Mutual<->Mutual (enable via STRICT_ROLE_MATCHING=true once traffic grows).
 */
export const STRICT_ROLE_MATCHING =
  process.env.STRICT_ROLE_MATCHING === "true";
export const FLEXIBLE_BRIDGE_MS = 4000;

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
  private declinedHandoffRooms = new Set<string>();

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
    allowFlexibleBridge = false,
  ):
    | {
        matched: true;
        room: ActiveRoom;
        payloads: Record<string, MatchPayload>;
        isFlexibleMatch: boolean;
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

    const matchIndex = this.findBestMatchIndex(entry, allowFlexibleBridge);
    if (matchIndex === -1) {
      this.queue.push(entry);
      return {
        matched: false,
        position: this.queue.length,
        waitingCount: this.queue.length,
      };
    }

    const [partner] = this.queue.splice(matchIndex, 1);
    const { room, payloads, isFlexibleMatch } = this.createHumanRoom(
      partner,
      entry,
    );

    return { matched: true, room, payloads, isFlexibleMatch };
  }

  private createHumanRoom(
    partner: QueueEntry,
    entry: QueueEntry,
  ): {
    room: ActiveRoom;
    payloads: Record<string, MatchPayload>;
    isFlexibleMatch: boolean;
  } {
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
    const isFlexibleMatch = !isCompatibleRole(partner.role, entry.role);

    const payloads: Record<string, MatchPayload> = {
      [partner.socketId]: {
        roomId,
        myHandle: partner.handle,
        partnerHandle: entry.handle,
        partnerRole: entry.role,
        sharedMoods,
        partnerPrompt: entry.promptAnswer,
        isFlexibleMatch,
      },
      [entry.socketId]: {
        roomId,
        myHandle: entry.handle,
        partnerHandle: partner.handle,
        partnerRole: partner.role,
        sharedMoods,
        partnerPrompt: partner.promptAnswer,
        isFlexibleMatch,
      },
    };

    return { room, payloads, isFlexibleMatch };
  }

  /** Bridges a waiting socket with any non-blocked waiting human after the bridge delay. */
  tryBridgeSocket(socketId: string): {
    room: ActiveRoom;
    payloads: Record<string, MatchPayload>;
    isFlexibleMatch: boolean;
  } | null {
    if (STRICT_ROLE_MATCHING) return null;
    const selfIdx = this.queue.findIndex((e) => e.socketId === socketId);
    if (selfIdx === -1) return null;

    const entry = this.queue[selfIdx];
    const matchIndex = this.findBestMatchIndex(entry, true);
    if (matchIndex === -1) return null;

    const partner = this.queue[matchIndex];
    // Remove both indices safely (higher index first)
    const first = Math.max(selfIdx, matchIndex);
    const second = Math.min(selfIdx, matchIndex);
    this.queue.splice(first, 1);
    this.queue.splice(second, 1);

    return this.createHumanRoom(partner, entry);
  }

  private findBestMatchIndex(
    incoming: QueueEntry,
    allowFlexibleBridge: boolean,
  ): number {
    let bestIndex = -1;
    let bestScore = -1;
    const now = Date.now();

    for (let i = 0; i < this.queue.length; i++) {
      const candidate = this.queue[i];
      if (candidate.socketId === incoming.socketId) continue;
      if (this.isBlockedPair(incoming.socketId, candidate.socketId)) continue;

      const exact = isCompatibleRole(incoming.role, candidate.role);
      const canBridge =
        !STRICT_ROLE_MATCHING &&
        (allowFlexibleBridge || now - candidate.joinedAt >= FLEXIBLE_BRIDGE_MS);

      if (!exact && !canBridge) continue;

      const sharedCount = getSharedMoods(
        incoming.moods,
        candidate.moods,
      ).length;
      const waitSeconds = Math.floor((now - candidate.joinedAt) / 1000);
      // Exact compatible roles always beat bridged cross-role matches
      const rolePriority = exact ? 5000 : 0;
      const score = rolePriority + sharedCount * 1000 + Math.min(waitSeconds, 999);

      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }

    return bestIndex;
  }

  getQueueEntry(socketId: string): QueueEntry | undefined {
    return this.queue.find((entry) => entry.socketId === socketId);
  }

  markAiHandoffDeclined(roomId: string): void {
    this.declinedHandoffRooms.add(roomId);
  }

  /** Finds active Hearth AI users who could be notified when a human enters the queue. */
  getEligibleAiRoomsForCandidate(candidate: QueueEntry): {
    userSocketId: string;
    roomId: string;
    notice: HumanAvailablePayload;
  }[] {
    const matches: {
      userSocketId: string;
      roomId: string;
      score: number;
      notice: HumanAvailablePayload;
    }[] = [];

    for (const room of this.rooms.values()) {
      if (!room.isAiCompanion) continue;
      if (this.declinedHandoffRooms.has(room.roomId)) continue;
      const humanUser = room.users[0];
      if (!humanUser || humanUser.socketId === candidate.socketId) continue;
      if (this.isBlockedPair(humanUser.socketId, candidate.socketId)) continue;

      const exact = isCompatibleRole(humanUser.role, candidate.role);
      if (STRICT_ROLE_MATCHING && !exact) continue;

      const sharedMoods = getSharedMoods(humanUser.moods, candidate.moods);
      const score = (exact ? 5000 : 0) + sharedMoods.length * 1000;
      matches.push({
        userSocketId: humanUser.socketId,
        roomId: room.roomId,
        score,
        notice: {
          candidateRole: candidate.role,
          sharedMoods,
        },
      });
    }

    return matches
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)
      .map(({ userSocketId, roomId, notice }) => ({
        userSocketId,
        roomId,
        notice,
      }));
  }

  /** Moves a user out of an active Hearth AI room into a live 1-on-1 room with a waiting human. */
  switchAiUserToHuman(socketId: string): {
    oldAiRoomId: string;
    waitingSocketId: string;
    room: ActiveRoom;
    payloads: Record<string, MatchPayload>;
    isFlexibleMatch: boolean;
  } | null {
    const currentRoom = this.getRoomBySocket(socketId);
    if (!currentRoom || !currentRoom.isAiCompanion) return null;

    const switcher = currentRoom.users.find((u) => u.socketId === socketId);
    if (!switcher) return null;

    const matchIndex = this.findBestMatchIndex(switcher, !STRICT_ROLE_MATCHING);
    if (matchIndex === -1) return null;

    const [waitingPartner] = this.queue.splice(matchIndex, 1);
    const oldAiRoomId = currentRoom.roomId;
    this.leaveRoom(socketId);

    const freshSwitcher: QueueEntry = {
      ...switcher,
      joinedAt: Date.now(),
    };
    const { room, payloads, isFlexibleMatch } = this.createHumanRoom(
      waitingPartner,
      freshSwitcher,
    );

    return {
      oldAiRoomId,
      waitingSocketId: waitingPartner.socketId,
      room,
      payloads,
      isFlexibleMatch,
    };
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
    this.declinedHandoffRooms.delete(roomId);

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
