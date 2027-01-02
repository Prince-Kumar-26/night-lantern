# Changelog & Decisions Log

This document records every milestone, architectural decision, feature addition, and change made throughout the project.

---

## [2026-12-24] Project Initialization & Planning
### Decisions Made
1. **Text-Only First:** Chose text-only 1-on-1 conversations for v1 to lower emotional friction, protect privacy, and avoid moderation issues common in video/voice chat.
2. **Intent-Based Roles (`Talker` / `Mutual` / `Listener`):** Replaced traditional `Male / Female` filters with switchable emotional intent roles to eliminate 2-second skip roulette.
3. **100% Free & Web-First:** Chose a responsive, mobile-friendly web app (Next.js + Tailwind CSS + Socket.io) so anyone on any device/screen ratio can use it immediately without installing an app or paying.
4. **Living Documentation:** Established `docs/` (`PROJECT_OVERVIEW.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `CHANGELOG_AND_DECISIONS.md`) to track every step of the build.

### Files Created
- `README.md`
- `docs/PROJECT_OVERVIEW.md`
- `docs/REQUIREMENTS.md`
- `docs/ARCHITECTURE.md`
- `docs/CHANGELOG_AND_DECISIONS.md`

### Next Planned Step
- Scaffold the Next.js + TypeScript + Tailwind CSS + Socket.io prototype and verify real-time 1-on-1 matching locally.

---

## [2026-12-24] Step 1: Project Scaffolding & Base Setup
### Implemented
- Created `package.json` with Next.js 15, React 19, Tailwind CSS v4, Socket.io (`socket.io` + `socket.io-client`), `lucide-react`, TypeScript, and `tsx`.
- Configured `tsconfig.json`, `next.config.ts`, and `postcss.config.mjs`.
- Set up mobile-first dark theme and dynamic viewport (`100dvh`) utilities in `src/app/globals.css` and `src/app/layout.tsx` (`viewportFit: "cover"`).
- Created custom Node.js + Next.js + Socket.io server in `server.ts`.
- Created initial landing shell in `src/app/page.tsx` that connects to Socket.io and displays real-time connection status.

### Next Planned Step
- **Step 2 & 3:** Build the Talker / Mutual / Listener onboarding UI, mood tags, and real-time matching queue engine.

---

## [2026-12-24] Step 2: Role & Mood Onboarding UI
### Implemented
- Defined shared TypeScript contracts in `src/lib/types.ts` (`IntentRole`, `RoleOption`, `QueueJoinPayload`, `MatchPayload`, `ChatMessage`).
- Defined role metadata, 8 mood tags (capped at 3 selections), and 160-char prompt limit in `src/lib/constants.ts`.
- Built `src/components/RoleOnboarding.tsx`: responsive 3-card **Talker / Mutual / Listener** selector, mood pill selector, optional 1-line context prompt, and live connection indicator.
- Updated `src/app/page.tsx` to connect the onboarding flow with a calm searching view and a *Cancel & Change Role* action.
- Updated `docs/REQUIREMENTS.md` and `README.md` to reflect the exact onboarding UX.

### Next Planned Step
- **Step 3:** Implement the server-side real-time matching queue engine in `server.ts` and connect the client `searching` view to live Socket.io events.

---

## [2026-12-24] Step 3: Real-Time Matching Queue Engine
### Implemented
- Created `src/server/matchingEngine.ts` with `MatchingEngine` and `generateAnonymousHandle()`:
  - Pairs `talker` <-> `listener` and `mutual` <-> `mutual`.
  - Scores candidates by shared mood tag count first, then longest queue wait time to prevent starvation.
  - Manages active rooms, queue snapshots, and graceful room/queue cleanup.
- Wired `queue:join`, `queue:leave`, `chat:leave`, and `disconnect` handlers in `server.ts`.
- Updated `src/app/page.tsx` to emit `queue:join` / `queue:leave` / `chat:leave`, show live queue position, and transition to a matched summary card when paired.
- Updated `docs/ARCHITECTURE.md` and `README.md`.

### Next Planned Step
- **Step 4:** Build the full 1-on-1 text chat room UI (`src/components/ChatRoom.tsx`) with live messaging, typing indicators, and an Icebreaker helper.

---

## [2026-12-24] Step 4: 1-on-1 Text Chat Room
### Implemented
- Added `MAX_MESSAGE_LENGTH` (1000 chars) and `ICEBREAKERS` prompts to `src/lib/constants.ts`.
- Added `chat:message` and `chat:typing` handlers in `server.ts` with room membership validation and message length enforcement.
- Built `src/components/ChatRoom.tsx` with:
  - Responsive `100dvh` mobile-first layout and centered desktop card.
  - Partner handle, role badge, shared moods, and partner's context note pinned at the top.
  - Auto-scrolling message feed, timestamps, live typing indicator, and an Icebreaker prompt button.
  - Graceful partner-left banner with *Find Someone New (Switch Role)*.
- Wired `ChatRoom` into `src/app/page.tsx` and updated `README.md`.

### Next Planned Step
- **Step 5:** Add anti-skip cooldowns, server-side profanity/abuse filtering, one-tap *Report & Leave*, and crisis helpline resource banners.

---

## [2026-12-24] Step 5: Anti-Skip & Safety Guardrails
### Implemented
- Created `src/server/safety.ts` with:
  - `SkipCooldownTracker`: applies a 20-second cooldown after 2 consecutive rapid exits (<30s).
  - `checkAbusiveContent()`: blocks explicit sexual/gender-hunting solicitation in notes and chat messages (`safety:message_blocked`).
  - `detectCrisisSignal()` & `CRISIS_RESOURCES`: surfaces free US/Canada, India, UK, and international helpline resources (`safety:crisis_resources`) when crisis keywords appear.
- Added `blockPair()` to `src/server/matchingEngine.ts` so reported users cannot be re-matched.
- Wired `chat:report`, `queue:cooldown`, `safety:message_blocked`, and `safety:crisis_resources` in `server.ts`, `src/app/page.tsx`, `src/components/RoleOnboarding.tsx`, and `src/components/ChatRoom.tsx`.
- Updated `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, and `README.md`.

### Next Planned Step
- **Step 6:** End-to-end verification (two-client matching, chat, rapid-skip cooldown, safety triggers) and final documentation polish.

---

## [2026-12-24] Step 6: End-to-End Verification & Documentation Polish
### Verified
- Ran automated E2E verification against `server.ts` (`NODE_ENV=production` on port 3099):
  - `HTTP GET /` returned `200`.
  - Two Socket.io clients (`Talker` + `Listener`) connected and matched with shared moods and partner context note.
  - Real-time chat message delivery verified.
  - Gender-hunting solicitation (`"are you a girl?"`) blocked via `safety:message_blocked`.
  - Crisis phrase (`"I feel like I want to die"`) triggered `safety:crisis_resources`.
  - Two consecutive rapid exits (<30s) triggered a `20s` `queue:cooldown`.
- Updated `README.md` with a VS Code quick-start and manual testing guide.

### Next Planned Step
- Gather feedback from manual two-tab / mobile testing and plan Phase 2 (optional persistent accounts, Trusted Listener karma, and Campfire Rooms).

---

## [2026-12-24] UI & Typography Redesign (Full-Window Responsive)
### Implemented
- Loaded `Plus_Jakarta_Sans` via `next/font/google` in `src/app/layout.tsx` and added ambient night-sky gradient styling in `src/app/globals.css`.
- Redesigned `src/components/RoleOnboarding.tsx` into a balanced 2-column desktop layout (`max-w-6xl`) with an editorial intro on the left and the spacious interactive role/mood/note card on the right (collapsing cleanly to 1 column on mobile).
- Expanded `src/components/ChatRoom.tsx` to fill the viewport (`max-w-6xl`, `calc(100dvh - 2.5rem)`) with a dedicated desktop context sidebar (`hidden lg:flex lg:w-72`) and full-screen mobile view.
- Added a minimal top navbar and footer in `src/app/page.tsx`.

---

## [2026-12-24] Hearth AI Listener Companion (Cold-Start Solution)
### Implemented
- Created `src/server/hearthAgent.ts` (`HearthAgentManager`) with a 12-message per-room context window and automatic 2-tier routing:
  - **Tier 1:** Free-tier cloud LLM (`GROQ_API_KEY` via `llama-3.1-8b-instant` or `GEMINI_API_KEY` via `gemini-2.5-flash`).
  - **Tier 3:** Automatic built-in empathetic active-listening fallback when no key is configured or rate limits are reached.
- Added `popQueueEntry()` and `createAiRoom()` in `src/server/matchingEngine.ts` and a 9-second human-first fallback timer in `server.ts` for `talker` and `mutual` users.
- Added transparent UI in `src/components/ChatRoom.tsx`: an `i` info popover beside **Hearth**'s name and a dismissible (`×`) 2–3 line transparency banner at the top of the chat.
- Added `.env.example` and updated `docs/ARCHITECTURE.md`, `docs/REQUIREMENTS.md`, and `README.md`.

---

## [2026-12-24] Optional Accounts, SQLite Database & Hearth Personal Memory
### Implemented
- Created `src/server/db.ts` using Node's built-in `node:sqlite` (`data/nightlantern.db`) with `users`, `sessions`, `hearth_conversations`, and `hearth_messages` tables, plus `scrypt` password hashing.
- Created `src/server/apiRouter.ts` for `/api/auth/me`, `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/memory`, `/api/memory/summary`, and `/api/memory/conversations/:id`.
- Updated `src/server/hearthAgent.ts` and `server.ts` to maintain a private per-user `memorySummary` (only accessible to Hearth and the user, never shared with human matches) and persist Hearth chats for logged-in users or anonymous users who opt to save on exit.
- Built `src/components/AuthModal.tsx`, `src/components/MemoryDrawer.tsx`, and the gentle Save-on-Exit prompt in `src/app/page.tsx`.
- Added `.gitignore` (ignoring `data/`, `.next/`, `node_modules/`, `.env*`).

### Next Planned Step
- Refine **Hearth**'s conversational personality & human-like listening behavior.

---

## [2026-12-24] Hearth Natural Pacing & Context Upgrade
### Implemented
- Loaded `.env.local` / `.env` automatically in `server.ts` so `GROQ_API_KEY` / `GEMINI_API_KEY` work immediately with `npm run dev`.
- Added 4.5s initial typing delay before Hearth's opening greeting and dynamic `computeTypingDelayMs()` (2s–7.5s based on reply length) in `src/server/hearthAgent.ts` and `server.ts`.
- Tuned Hearth's Tier 1 system prompt for casual, human-like late-night texting and improved Tier 3 fallback to reflect the user's actual words.

---

## [2026-12-24] Crisis Safety Guardrails & Typo-Resilient Detection
### Implemented
- Expanded `CRISIS_PATTERNS` in `src/server/safety.ts` to catch common misspellings (`sucide`, `suiside`, `kms`) and indirect phrases (`no option to live`, `better off dead`, `end it all`).
- Added deterministic pre-LLM and post-LLM crisis overrides in `src/server/hearthAgent.ts`:
  - Detects crisis follow-ups (`should i do that?`, `yes or no` after crisis context).
  - Injects a strict `CRITICAL SAFETY OVERRIDE` into Tier 1 prompts and validates the reply (`isUnsafeCrisisReply`) so Hearth never validates, encourages, or stays neutral on self-harm.
  - Falls back to `CRISIS_SAFE_REPLY` (firmly saying no to self-harm + helpline numbers) whenever Tier 1 is unavailable or fails the safety check.
- Added startup provider logging in `server.ts` (`> Hearth LLM provider: ...`) and API error warnings in `hearthAgent.ts`.

---

## [2026-12-24] 10-Category Safety & De-Escalation Engine
### Implemented
- Replaced basic crisis regexes in `src/server/safety.ts` with `classifySafetyRisk()` covering 10 high-risk categories: `self_harm`, `hopelessness_goodbye`, `harm_to_others`, `dangerous_weapons`, `overdose_substance`, `domestic_abuse`, `extreme_anger`, `revenge_retaliation`, `eating_disorder`, and `panic_attack`.
- Updated `src/server/hearthAgent.ts` so every risk category (and follow-up yes/no traps) triggers a deterministic `safeReply` in Tier 3 and a `CRITICAL SAFETY OVERRIDE` + post-check in Tier 1.

---

## [2026-12-25] Landing Page Context Sections (How It Works, About Us, Quick Answers)
### Implemented
- Created `src/components/LandingInfoSections.tsx` with three minimal, scannable sections below the onboarding card: **How NightLantern works** (3 steps), **About us / Built for the quiet hours**, and **Quick answers** (4 FAQs).
- Rendered `LandingInfoSections` in `src/app/page.tsx` on the onboarding view.

---

## [2026-12-25] Consistent Display Names & Live Rename Dropdown
### Implemented
- Added `display_name` column to `users` in `src/server/db.ts` (auto-migrated via `ALTER TABLE`) so logged-in users keep a consistent display name across all chats, separate from their unique `username`.
- Added `generateHandleSuggestions()` in `src/lib/constants.ts`, `renameUserInRoom()` in `src/server/matchingEngine.ts`, and `chat:rename` / `chat:renamed` events in `server.ts`.
- Added an interactive Name Dropdown in `src/components/ChatRoom.tsx` with 5 refreshable handle suggestions plus a custom name input, persisting changes for logged-in users.
- Updated the FAQ wording in `src/components/LandingInfoSections.tsx`.

---

## [2026-12-25] v1.0 Security Hardening & Pre-Release Audit
### Implemented
- Added 64 KB JSON body size limit and per-IP auth rate limiting (15 attempts/min) in `src/server/apiRouter.ts`.
- Added HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`) in `server.ts`.

---

## [2026-12-25] Post-Session Shareable Lantern Cards (Zero PII)
### Implemented
- Created `src/components/LanternCardModal.tsx` using client-side HTML5 `<canvas>` to generate downloadable PNG cards (`1080x1920` Story & `1080x1080` Square) with zero personal info.
- Wired post-chat `post_chat` and `save_prompt` views in `src/app/page.tsx` so users can generate and download a Lantern Card after any meaningful session.

---

## [2026-12-25] Campus Topic Deep-Links, Back-to-Chat Close Button & Creator Embeds Doc
### Implemented
- Created `docs/FUTURE_CREATOR_EMBEDS.md` (and linked in `README.md`) to preserve the on-hold *"Need to talk tonight?"* creator embed plan.
- Added `Exam Stress` and `Hostel / Away from Home` mood tags plus `CAMPUS_TOPIC_LINKS` (`/?topic=exam-stress`, `/?topic=hostel-nights`, etc.) in `src/lib/constants.ts`, copyable links in `src/components/LandingInfoSections.tsx`, and URL query pre-selection in `src/app/page.tsx`.
- Added a top-right `×` (*Back to chat*) button on `save_prompt` and `post_chat` cards in `src/app/page.tsx` while keeping the active chat room alive until the user confirms leaving.

---

## [2026-12-25] Warm Lantern Color Palette & Google OAuth On-Hold Doc
### Implemented
- Saved Google OAuth + local accounts plan to `docs/FUTURE_GOOGLE_OAUTH.md` and linked in `README.md`.
- Unified the entire UI under the **Warm Lantern** palette (`#09090b` obsidian background, `#121116` matte charcoal cards, `#f5f2eb` warm ivory text, and `#fbbf24` / `amber-400` lantern glow accents) across `globals.css`, `layout.tsx`, `RoleOnboarding.tsx`, `LandingInfoSections.tsx`, `ChatRoom.tsx`, `AuthModal.tsx`, `MemoryDrawer.tsx`, `LanternCardModal.tsx`, and `page.tsx`, keeping the exact layout structure and features intact.

---

## [2026-12-25] Hearth Reflection Layer & Hero Typewriter Polish
### Implemented
- Added `buildInitialThinkingStatus()` and `buildReplyThinkingStatus()` in `src/server/hearthAgent.ts` and wired two-stage status → typing → message timing in `server.ts` so Hearth reflects on the user's mood/note/message before typing.
- Updated `src/components/ChatRoom.tsx` and `src/app/page.tsx` to display `partnerStatusText` before typing dots.
- Moved the main onboarding section upward (`pt-3 pb-8 sm:pt-4`) and added a typewriter animation to the hero headline in `src/components/RoleOnboarding.tsx`.

---

## [2026-12-25] Scroll Animations, Hover Effects & Micro-Interactions
### Implemented
- Created `src/components/Reveal.tsx` (`IntersectionObserver` scroll-reveal wrapper with staggered `delayMs` and `prefers-reduced-motion` support).
- Added smooth scroll behavior, `fadeInUp`, `modalIn`, `backdropIn` keyframes, and `prefers-reduced-motion` overrides in `src/app/globals.css`.
- Added staggered scroll reveals and hover/press micro-interactions across `src/components/LandingInfoSections.tsx` and `src/components/RoleOnboarding.tsx`.
- Added bubble entrance animations in `src/components/ChatRoom.tsx` and smooth modal/drawer entrance animations in `AuthModal.tsx`, `LanternCardModal.tsx`, and `MemoryDrawer.tsx`.

---

## [2026-12-25] Personal Lantern Light Dimmer Slider
### Implemented
- Created `src/components/LanternDimmer.tsx` — a center-aligned interactive lantern slider (`0%` dim obsidian to `100%` warm golden-amber glow, default `50%`), persisted in `localStorage` and synced across views.
- Connected `--lantern-warmth` CSS custom property in `src/app/globals.css` (`body` ambient glow + `.lantern-surface` card/room aura).
- Placed `LanternDimmer` in the center of the home navbar (`src/app/page.tsx`) and in the chat room header (`src/components/ChatRoom.tsx`).

---

## [2026-12-25] Lantern Cursor Glow & Scroll Floating Dimmer
### Implemented
- Created `src/components/LanternCursor.tsx` (mounted in `src/app/layout.tsx`) so the mouse cursor radiates a soft, warm lantern glow across the page, scaling with `--lantern-warmth` and respecting `prefers-reduced-motion` and touch devices.
- Added a scroll-aware floating `LanternDimmer` at top-center in `src/app/page.tsx` when scrolled (`scrollY > 80`), auto-hiding after 5 seconds of inactivity while keeping the original navbar dimmer permanently visible at the top.

---

## [2026-12-25] Pre-Deployment Audit, Mobile Responsiveness Fix & Documentation Sync
### Fixed & Improved
- Added mobile & tablet (`< lg`) display-name rename bar and viewport-clamped popovers (`max-w-[calc(100vw-2rem)]`) in `src/components/ChatRoom.tsx`, plus `overflow-x: hidden` in `src/app/globals.css` for 320px+ screens.
- Configured production host binding (`0.0.0.0` when `NODE_ENV=production`) and `APP_ORIGIN` CORS support in `server.ts`.
- Added `GET /api/health` liveness endpoint and automatic `; Secure` cookie flag over HTTPS (`x-forwarded-proto: https`) in `src/server/apiRouter.ts`.
- Synced `README.md`, `docs/PROJECT_OVERVIEW.md`, `docs/REQUIREMENTS.md`, and `docs/ARCHITECTURE.md` with all v1.0 features.

---

## [2026-12-25] Multi-Key LLM Rotation & Node Engine Spec
### Implemented
- Added round-robin + failure-cooldown rotation in `src/server/hearthAgent.ts` for `GROQ_API_KEYS` (multiple comma-separated keys) and `GEMINI_API_KEYS` (multiple comma-separated backup keys), still backwards-compatible with single `GROQ_API_KEY` / `GEMINI_API_KEY`.
- Updated `server.ts` startup log to show exact loaded key counts (`Tier 1 active (X Groq keys, Y Gemini keys)`).
- Documented exact key setup instructions in `.env.example` and added `"engines": { "node": ">=22.12.0" }` to `package.json`.

---

## [2026-12-25] Lantern Favicon, Social Link Preview (OG) & Disclaimer Modal
### Implemented
- Created glowing lantern website icon in `src/app/icon.svg`.
- Created dynamic `1200x630` OpenGraph preview image in `src/app/opengraph-image.tsx` and enriched `metadata` (`openGraph`, `twitter`, `keywords`, `metadataBase`) in `src/app/layout.tsx`.
- Built `src/components/SafetyDisclaimerModal.tsx` (*Peer Support, Not Medical Advice*, *How Your Privacy Works*, *Community Rules*) and linked it below the matching CTA in `src/components/RoleOnboarding.tsx` and in the footer of `src/app/page.tsx`.

---

## [2026-12-26] Railway Production Runtime Fix
### Fixed
- Moved `tsx`, `cross-env`, `tailwindcss`, `@tailwindcss/postcss`, and `typescript` from `devDependencies` to `dependencies` in `package.json` so `npm install` installs runtime/build dependencies even when `NODE_ENV=production` is set on Railway.
- Added `.node-version` (`22`) so hosting providers select Node 22+ for built-in `node:sqlite`.
- Fixed `server.ts` listening host in production: ignored system `process.env.HOSTNAME` (which Railway sets to the container replica ID) and called `httpServer.listen(port)` dual-stack so Railway's edge proxy reaches the app cleanly.

---

## [2026-12-26] v1.0 Public Launch & README Overhaul
### Implemented
- Verified live production deployment at `https://nightlantern.in` (Railway + Cloudflare DNS/SSL + `/api/health` + WebSockets).
- Overhauled `README.md` with NightLantern badges, live link, **Why NightLantern (No Gender Roulette)** comparison table, v1.0 feature summary, local setup guide, safety/privacy summary, documentation index, roadmap, and contributing guide.

---

## [2026-12-26] Technical SEO, Structured Data & Late-Night Guide Pages (Phase 1)
### Implemented
- Added canonical URL (`alternates.canonical: "/"`) and `JSON-LD` (`Organization`, `WebSite`, `WebApplication`, `FAQPage`) in `src/app/layout.tsx`.
- Added `src/app/robots.ts` (`/robots.txt`) and `src/app/sitemap.ts` (`/sitemap.xml`).
- Created shared `src/components/SubpageShell.tsx` and dedicated indexable Warm Lantern pages:
  - `/about` (`src/app/about/page.tsx`)
  - `/safety` (`src/app/safety/page.tsx`)
  - `/guides` (`src/app/guides/page.tsx`)
  - `/guides/anonymous-chat-vs-peer-support`
  - `/guides/how-to-choose-night-chat`
  - `/guides/late-night-loneliness`
- Added crawlable internal `<Link>` navigation across `src/components/LandingInfoSections.tsx` and the footer in `src/app/page.tsx`.

---

## [2026-12-27] Bing & Search Engine OpenGraph + JSON-LD Polish
### Fixed
- Added `og:url` to `src/app/layout.tsx` and page-specific `openGraph` metadata (`title`, `description`, `url`, `type`) across `/about`, `/safety`, `/guides`, and all 3 guide pages.
- Updated `Organization.logo` in `JSON-LD` to the PNG `ImageObject` (`/opengraph-image`) and scoped `FAQPage` `JSON-LD` exclusively to `/` inside `src/components/LandingInfoSections.tsx`.
- Split `@graph` JSON-LD into separate top-level `Organization`, `WebSite`, and `WebApplication` scripts in `src/app/layout.tsx` and replaced UTF-8 em-dashes (`—`) in HTML metadata/OG tags with ASCII hyphens (`-`) to prevent mojibake in Bing's parser.

---

## [2026-12-28] Full Site Structure, Privacy/Terms, Targeted Guides & IndexNow
### Implemented
- Saved external growth/citation playbook to `docs/FUTURE_GROWTH_DISTRIBUTION.md` (on hold) and linked in `README.md`.
- Added mandatory trust pages `/privacy` (`src/app/privacy/page.tsx`) and `/terms` (`src/app/terms/page.tsx`).
- Added two targeted long-tail late-night guides: `/guides/safe-omegle-alternative-for-venting` and `/guides/talk-when-you-cant-sleep-at-2am`.
- Added `IndexNow` verification key (`public/8f3a9d4e2c1b7a6f5e0d9c8b7a6f5e4d.txt`) and `npm run indexnow` (`scripts/ping-indexnow.mjs`) for instant Bing/DuckDuckGo/Yandex crawl notification.
- Updated `src/app/sitemap.ts`, `src/components/SubpageShell.tsx`, `src/components/LandingInfoSections.tsx`, `src/app/page.tsx`, and `src/app/opengraph-image.tsx` alt text.

---

## [2026-12-25] Groq Model Auto-Discovery Fix (404 Resolution)
### Fixed
- Replaced retired hardcoded `llama-3.1-8b-instant` in `src/server/hearthAgent.ts` with `resolveGroqModel()`, which queries `https://api.groq.com/openai/v1/models` and selects an active chat model (preferring `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`, or `GROQ_MODEL` override).


---

## [2027-01-01] Security, Reliability & Production Hardening Pass
### Fixed & Hardened
- **Proxy-aware auth rate limiting & memory hygiene (`src/server/apiRouter.ts`):** Added `getClientIp()` (`cf-connecting-ip` -> `x-forwarded-for` -> socket address) so Cloudflare + Railway visitors no longer share one IP bucket, pruned expired `authAttempts` entries, guarded malformed cookies in `parseCookies`, and returned `413` / `400` explicitly from `readJsonBody()`.
- **SQLite persistence & session cleanup (`src/server/db.ts`, `.env.example`):** Made `DATA_DIR` configurable via `process.env.DATA_DIR` (ready for a Railway Persistent Volume) and added startup + periodic `pruneExpiredSessions()` cleanup.
- **Socket.io rate limits & AI concurrency guards (`server.ts`, `src/server/safety.ts`):** Added `SlidingWindowRateLimiter` for `queue:join`, `chat:message`, `chat:typing`, and `chat:rename`, lowered `maxHttpBufferSize` to `64 KB`, tracked room timers for immediate cleanup on leave/disconnect, and prevented overlapping Hearth LLM calls (`aiReplyInFlight` / `pendingAiText`).
- **API key hygiene (`src/server/hearthAgent.ts`):** Moved the Gemini API key out of the URL query string into the `x-goog-api-key` request header.
- **HTTP security headers & mobile zoom accessibility (`server.ts`, `src/app/layout.tsx`):** Added `Content-Security-Policy`, `Permissions-Policy` (blocking camera, microphone, geolocation), and HTTPS-conditional `Strict-Transport-Security`, and removed `maximumScale: 1` from the viewport meta tag.


---

## [2027-01-02] Anonymous Product Funnel, User Feedback, Creator Insights DB Viewer & Early-Stage Flexible Matching
### Implemented
- **Anonymous Product Funnel & Creator DB Explorer (`src/server/db.ts`, `src/server/apiRouter.ts`, `src/app/insights/page.tsx`, `src/components/InsightsDashboard.tsx`):**
  - Added `analytics_events` and `feedback` tables in `nightlantern.db` (zero message text, zero PII in funnel events).
  - Added `POST /api/analytics` (landing views, Lantern Cards), `POST /api/feedback`, and `GET /api/admin/overview` (protected by `ADMIN_SECRET` via constant-time `timingSafeEqual`, with `password_hash` and session tokens excluded from table previews).
  - Built private `/insights` Creator Dashboard (`robots: noindex, nofollow`, disallowed in `robots.ts`) displaying 24h/7d/all-time conversion funnels, top moods, role distributions, user feedback inbox, and read-only SQLite table tabs.
- **User Feedback System (`src/components/FeedbackModal.tsx`, `src/app/page.tsx`):**
  - Added post-chat quick check-in (`PostChatFeedbackCard` on `post_chat` and `save_prompt`) plus an always-available `"Share Feedback"` modal in the homepage footer.
- **Early-Stage Open Matching, Smart Wait & Human Handoff (`src/server/matchingEngine.ts`, `server.ts`, `src/components/ChatRoom.tsx`, `src/app/page.tsx`):**
  - Added toggleable `STRICT_ROLE_MATCHING` (`false` by default in `.env.example` / `matchingEngine.ts`): exact role pairs keep top priority (`+5000` score), then any waiting roles (`Talker`, `Mutual`, `Listener`) bridge cleanly after `FLEXIBLE_BRIDGE_MS` (4s) with a transparent `isFlexibleMatch` note.
  - Upgraded Hearth fallback to a Smart Wait Window (`14s` base, `19s` when multiple clients/queue activity are present) with live `queue:status` phase hints.
  - Added live **"Human just came online"** handoff (`match:human_available`, `chat:switch_to_human`, `chat:handoff_decline`, `chat:handoff_unavailable`), allowing a user chatting with Hearth to switch seamlessly into a 1-on-1 human chat when someone joins.

- **Stricter Admin Lockout (`src/server/apiRouter.ts`):** Tightened `/api/admin/overview` brute-force protection to **2 failed attempts**, triggering a **15-minute IP lockout** (`429 Too Many Requests` + `Retry-After` header) while resetting on valid sign-in.
