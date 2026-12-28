<div align="center">

# 🏮 NightLantern

**A quiet, 100% free place to talk when you can't sleep.**

*Anonymous, text-first 1-on-1 peer support — matched by emotional intent, never by gender or profiles.*

[![Live Site](https://img.shields.io/badge/Live-nightlantern.in-F59E0B?style=for-the-badge&logo=lantern&logoColor=white)](https://nightlantern.in)
[![License: MIT](https://img.shields.io/badge/License-MIT-FCD34D?style=for-the-badge)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-121116?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![Socket.io](https://img.shields.io/badge/Realtime-Socket.io-121116?style=for-the-badge&logo=socketdotio)](https://socket.io/)

**[🌐 Try It Live at nightlantern.in](https://nightlantern.in)** · **[📖 Documentation](docs/PROJECT_OVERVIEW.md)** · **[🛡️ Safety & Privacy](#-safety--privacy-first)**

</div>

---

## 🌙 Why NightLantern? (No Gender Roulette)

Most "talk to strangers" websites fail people who are genuinely lonely. Because they center around **`Male / Female`** filters, profiles, or paywalls, users end up skipping every 2–3 seconds chasing a specific gender or dating agenda—leaving vulnerable people feeling even more isolated at 2 AM.

**NightLantern removes that incentive completely:**

| Traditional Random Chat Sites | 🏮 NightLantern (v1.0) |
| :--- | :--- |
| ❌ `M / F` gender filters & profile hunting | ✅ **Intent-based roles:** **Talker**, **Mutual**, or **Listener** |
| ❌ 2-second skip culture & ghosting | ✅ **Shared context note + rapid-skip cooldowns** |
| ❌ Cold blank `"hi"` boxes | ✅ **Mood tags** & optional 1-line note before matching |
| ❌ Paywalls & per-minute listener fees | ✅ **100% free** — no coins, subscriptions, or ads |
| ❌ Empty queue when traffic is low | ✅ **Hearth** (transparent AI listener fallback after 9s) |

---

## ✨ What's in v1.0

- **🎭 Switchable Intent Roles:** Choose **Talker** (*need to vent*), **Mutual** (*keep each other company*), or **Listener** (*here to support someone*) before every search.
- **🕯️ Personal Room Light Dimmer & Cursor Glow:** Slide the center lantern (`0%–100%`) to dim or warm the entire room to match your eyes at night, paired with a soft cursor lantern light.
- **🧠 Hearth — Transparent AI Listener Fallback:** If no human listener is online within **9 seconds** (`Talker` / `Mutual`), **Hearth** joins transparently (with an `i` info popover, dismissible banner, natural reflection status, and realistic typing delays), powered by multi-key **Groq / Gemini** rotation with an offline active-listening fallback.
- **🔐 Optional Accounts & Private Memory Notes:** Start chatting anonymously in **1 click**—or optionally sign in (even on exit) to save Hearth chats and a private **Memory Summary** in SQLite.
- **🏷️ Consistent Display Names & Live Rename:** Signed-in users keep a consistent display name across sessions and can switch names mid-chat via suggestions or a custom name.
- **🎓 Campus & Late-Night Topic Deep-Links:** Share direct links like `/?topic=exam-stress` or `/?topic=hostel-nights` in college and hostel groups.
- **🃏 Zero-PII Lantern Cards:** Download a clean `9:16` Story or `1:1` Square PNG reflection card after a meaningful chat without exposing any personal details.
- **🛡️ 10-Category Safety & De-Escalation Engine:** Built-in protection for self-harm, harm to others, extreme anger, abuse, panic attacks, gender-hunting solicitation, and one-tap **Report & Leave**, with free crisis helpline banners.

---

## 🚦 Project Status

- **Current Version:** `v1.0.0` — **Live in Production** at **[https://nightlantern.in](https://nightlantern.in)**
- **Hosted Stack:** Railway (Node.js 22 + Custom Socket.io server) + Cloudflare DNS/SSL
- **Open-Source License:** MIT ([LICENSE](LICENSE))

---

## 🛠️ Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 (`Plus Jakarta Sans`)
- **Real-Time Engine:** Custom Node.js HTTP + Socket.io server ([server.ts](server.ts))
- **Database:** Built-in Node.js SQLite (`node:sqlite` at `data/nightlantern.db`) with `scrypt` password hashing & `HttpOnly` sessions
- **AI Companion (Hearth):** Multi-key rotation across Groq & Gemini free tiers + deterministic Tier 3 local fallback

---

## 🚀 Run Locally in 3 Minutes

### Prerequisites
- **Node.js `>= 22.12.0`** (required for built-in `node:sqlite`)

### Setup
```bash
git clone https://github.com/Prince-Kumar-26/night-lantern.git
cd night-lantern
npm install
```

*(Optional)* Enable Tier 1 AI replies for **Hearth** by copying `.env.example` to `.env.local` and adding free API key(s) from [Groq](https://console.groq.com) or [Google AI Studio](https://aistudio.google.com):
```bash
cp .env.example .env.local
```
```env
GROQ_API_KEYS=gsk_your_key_1,gsk_your_key_2
GEMINI_API_KEYS=AIza_your_backup_key
```

Start the development server:
```bash
npm run dev
```
Open `http://localhost:3000` in **two** browser tabs to test human-to-human matching, or wait **9 seconds** in one tab to test **Hearth**.

---

## 🛡️ Safety & Privacy First

- **Ephemeral Human Chats:** 1-on-1 conversations between real users are **never saved** on the server once you leave.
- **Private Memory Notes:** Only **Hearth** and the logged-in user can view or edit their personal Memory Summary—never shared with human matches.
- **Not Medical Therapy:** NightLantern is a peer-support platform, not licensed medical or clinical care. Crisis keywords immediately surface free helpline resources (`988`, `14416`, `116 123`, `findahelpline.com`).

---

## 📚 Project Documentation

Full living documentation is maintained in [`docs/`](docs/):

| Document | What's Inside |
| :--- | :--- |
| [Project Overview](docs/PROJECT_OVERVIEW.md) | Vision, problem statement, unique value, and real-world use cases |
| [Requirements Specification](docs/REQUIREMENTS.md) | Functional, UX, safety, and future-phase requirements |
| [System Architecture](docs/ARCHITECTURE.md) | Matching logic, HTTP/WebSocket contracts, and responsive design |
| [Changelog & Decisions](docs/CHANGELOG_AND_DECISIONS.md) | Complete chronological log of every feature and decision |
| [Future: Creator Embeds](docs/FUTURE_CREATOR_EMBEDS.md) | On-hold spec for *"Need to talk tonight?"* creator widgets |
| [Future: Google OAuth](docs/FUTURE_GOOGLE_OAUTH.md) | On-hold spec for 1-click Google Sign-In alongside local accounts |
| [Future: Growth & Citations](docs/FUTURE_GROWTH_DISTRIBUTION.md) | On-hold playbook for Dev.to, Product Hunt, Show HN, Reddit & directories |

---

## 🗺️ Roadmap (Post-v1.0)

- [ ] **v1.1:** Live *"People awake right now"* indicator & Listener appreciation badges
- [ ] **v1.2:** Optional Google OAuth sign-in ([spec](docs/FUTURE_GOOGLE_OAUTH.md)) & PostgreSQL adapter for multi-region scaling
- [ ] **v2.0:** Small moderated **Campfire Rooms** (3–5 person late-night topic check-ins) & Creator Embeds ([spec](docs/FUTURE_CREATOR_EMBEDS.md))

---

## 🤝 Contributing

Contributions are welcome! Whether it's improving safety detection, adding new languages/helplines, refining UI accessibility, or helping with v1.1 features:
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-idea`)
3. Commit your changes (`git commit -m "Add your idea"`)
4. Push and open a Pull Request

---

<div align="center">
  <sub>Built with warmth for the quiet hours · <a href="https://nightlantern.in">nightlantern.in</a></sub>
</div>
