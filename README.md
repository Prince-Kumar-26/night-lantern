# NightLantern — Anonymous Peer Support & Late-Night Conversation

A free, mobile-friendly, text-first web platform where people who feel lonely, restless, or unable to sleep can connect 1-on-1 for genuine human conversation—without paywalls, profiles, or gender-hunting.

---

## Core Features (v1.0)
- **Intent-Based Matching (`Talker` / `Mutual` / `Listener`):** Replaces `Male / Female` roulette with emotional intent roles, switchable before every search.
- **Mood Tags & Context Note:** Up to 3 mood/topic tags (including **Exam Stress** and **Hostel / Away from Home**) plus an optional 160-character note and shareable campus topic deep-links (`/?topic=exam-stress`).
- **Hearth AI Listener Companion:** If no human matches within 9 seconds (`Talker` / `Mutual`), **Hearth** steps in transparently (`i` info popover + dismissible notice) with natural reflection/typing delays, powered by Groq free-tier API (`GROQ_API_KEY`) or Gemini (`GEMINI_API_KEY`) with automatic Tier 3 local fallback.
- **Optional Accounts & Personal Memory Notes:** Start chatting anonymously in 1 click, or optionally sign in/up (even on exit) to save Hearth conversations and a private Memory Summary in SQLite (`data/nightlantern.db`).
- **Consistent Display Names & Live Rename:** Logged-in users keep a consistent display name across sessions and can switch names mid-chat via suggestions or a custom name.
- **10-Category Safety & De-Escalation Engine:** Rapid-skip cooldowns, gender-hunting/solicitation blocking, one-tap **Report & Leave**, and automatic crisis/de-escalation protection with helpline banners.
- **Warm Lantern UI & Personal Room Dimmer:** Adjustable center **Lantern Light Dimmer** (`0%–100%`, synced across home & chat with 5s floating scroll bar), cursor lantern glow, and post-session zero-PII **Lantern Cards**.

---

## Project Documentation
Every decision, requirement, architecture detail, and change is tracked in `docs/`:

- [Project Overview & Use Cases](docs/PROJECT_OVERVIEW.md) — Vision, problem statement, target audience, and real-world use cases.
- [Requirements Specification](docs/REQUIREMENTS.md) — Functional, non-functional, UX, safety, and future-phase requirements.
- [System Architecture](docs/ARCHITECTURE.md) — Tech stack, matching engine, API routes, WebSocket events, and responsive layout architecture.
- [Changelog & Decisions Log](docs/CHANGELOG_AND_DECISIONS.md) — Running log of everything built, changed, and decided.
- [Future Feature: Creator & Community Embeds](docs/FUTURE_CREATOR_EMBEDS.md) — On-hold spec for the *"Need to talk tonight?"* widget.
- [Future Feature: Google OAuth Login](docs/FUTURE_GOOGLE_OAUTH.md) — On-hold spec for 1-click Google Sign-In alongside local accounts.

---

## Status
- **Current Phase:** v1.0 Prototype Ready for Initial Hosting & Real-User Testing.
- **Next Phase:** Live deployment + custom domain setup, followed by Phase 2 (Campfire Rooms, PostgreSQL migration, Google OAuth, Creator Embeds).

---

## Running & Testing in VS Code
1. Open `d:\PROJECTS\IDEA of Friendship` in **VS Code**.
2. *(Optional for Tier 1 Hearth AI)* Copy `.env.example` to `.env.local` and add your free `GROQ_API_KEY` or `GEMINI_API_KEY`.
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000` in **two** browser windows (or normal + Incognito) to test human-to-human matching, or wait 9 seconds in a single tab to chat with **Hearth**.
5. For production verification:
   ```bash
   npm run build
   npm run start
   ```
