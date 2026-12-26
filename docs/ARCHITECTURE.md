# System Architecture

## 1. Tech Stack (v1.0 & Scalable Foundation)
- **Frontend:** Next.js 15 (App Router, React 19, TypeScript) + Tailwind CSS v4 (`Plus Jakarta Sans`), with `robots.ts`, `sitemap.ts`, canonical metadata, `JSON-LD` structured data, and indexable `/about`, `/safety`, `/guides/*` routes.
- **Real-Time Transport:** Socket.io (WebSockets with automatic fallback)
- **Backend Server:** Custom Node.js + HTTP + Socket.io server (`server.ts`) wrapping Next.js
- **Database (v1.0):** Built-in Node.js SQLite (`node:sqlite`, stored at `data/nightlantern.db`) with `users`, `sessions`, `hearth_conversations`, and `hearth_messages` tables. Isolated in `src/server/db.ts` for clean migration to PostgreSQL later.
- **Hosting Strategy (WebSocket + Persistent Disk Compatible):**
  - Because NightLantern runs a stateful Socket.io server + SQLite file, deploy as a persistent Node.js service on **Railway**, **Render** (with Persistent Disk for `/app/data`), or **Fly.io** (with Volume)—**not** serverless-only Vercel functions.

---

## 2. Matching Engine Logic
When a user enters the queue, they submit:
```ts
interface QueueEntry {
  socketId: string;
  handle: string;
  role: 'talker' | 'mutual' | 'listener';
  moods: string[];
  promptAnswer?: string;
  joinedAt: number;
}
```

### Compatibility & Fallback
| User Role | Matches With | Fallback (after 9s) |
|---|---|---|
| `talker` | `listener` | **Hearth** (AI Listener) |
| `listener` | `talker` | Waits for Talker |
| `mutual` | `mutual` | **Hearth** (AI Listener) |

*Tie-breaking / Scoring:*
1. Exclude reported/blocked socket pairs (`blockPair`).
2. Exact role compatibility.
3. Number of overlapping `moods` tags.
4. Longest wait time in queue (`joinedAt`) to prevent starvation.

---

## 3. HTTP API & WebSocket Contract

### HTTP Endpoints (`src/server/apiRouter.ts`)
- `GET /api/health` — Liveness probe (`{ ok: true, uptime }`)
- `GET /api/auth/me` — Current authenticated user from `nl_session` cookie
- `POST /api/auth/signup` — Create optional account (+ optional `saveRoomId` persistence)
- `POST /api/auth/login` — Sign in (+ optional `saveRoomId` persistence)
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/memory` — Fetch user's `memorySummary` and saved Hearth conversations
- `PUT /api/memory/summary` — Edit or clear personal `memorySummary`
- `GET /api/memory/conversations/:id` — Fetch saved Hearth message transcript

### WebSocket Events (`server.ts`)
- **Client -> Server:**
  - `queue:join` (`{ role, moods, promptAnswer }`)
  - `queue:leave` ()
  - `chat:message` (`{ roomId, text }`)
  - `chat:typing` (`{ roomId, isTyping }`)
  - `chat:rename` (`{ roomId, newHandle }`)
  - `chat:leave` ()
  - `chat:report` (`{ roomId, reason }`)
- **Server -> Client:**
  - `queue:status` (`{ position, waitingCount }`)
  - `queue:cooldown` (`{ remainingSeconds }`)
  - `chat:matched` (`{ roomId, myHandle, partnerHandle, partnerRole, sharedMoods, partnerPrompt, isAiCompanion? }`)
  - `chat:message` (`{ id, senderHandle, text, timestamp }`)
  - `chat:typing` (`{ isTyping, statusText? }`)
  - `chat:renamed` (`{ oldHandle, newHandle }`)
  - `chat:partner_left` (`{ reason }`)
  - `safety:message_blocked` (`{ reason }`)
  - `safety:crisis_resources` (`{ resources }`)

### Server Modules
- `src/server/matchingEngine.ts` — Queue, room tracking, handle generator, pair blocking, and rename logic.
- `src/server/safety.ts` — `classifySafetyRisk()` (10 categories), `checkAbusiveContent()`, and `SkipCooldownTracker`.
- `src/server/hearthAgent.ts` — `HearthAgentManager` with Groq model auto-discovery (`resolveGroqModel`), Gemini fallback, Tier 3 local fallback, reflection statuses, and rolling Memory Summary updates.
- `src/server/db.ts` — SQLite schema, `scrypt` password hashing, sessions, and conversation storage.

---

## 4. Responsive Layout Architecture
- **Small & Standard Mobile (`320px – 639px`):** Full-viewport (`100dvh`) flex column, stacked navbar with centered `LanternDimmer`, compact chat header with dedicated mobile `You: <name> ▾` rename + dimmer bar, `max-w-[calc(100vw-2rem)]` popovers so nothing overflows horizontally.
- **Tablet (`640px – 1023px`):** Single-row navbar & chat header with centered `LanternDimmer`, compact mobile/tablet rename bar, and full-width comfortable padding.
- **Desktop & Wide Monitors (`1024px+`):** `max-w-6xl` 2-column onboarding hero + matching card, scroll-revealed landing info sections, and `max-w-6xl` chat room with dedicated `w-72` left context sidebar.
