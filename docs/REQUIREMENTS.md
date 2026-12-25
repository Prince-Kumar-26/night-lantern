# Requirements Specification

## 1. Functional Requirements (v1.0 Prototype)

### 1.1 Onboarding, Identity & Optional Accounts
- **No Mandatory Sign-Up:** Users can start chatting anonymously in one click.
- **Anonymous & Consistent Display Names:** Anonymous users receive calm generated pseudonyms (e.g., `QuietOwl-42`). Signed-in users keep a consistent `displayName` across sessions and can rename themselves mid-chat via suggestions or a custom name.
- **Optional Personal Accounts:** Username + password login/signup (on the main page or via a gentle *Save-on-Exit* prompt after Hearth chats) to persist **Hearth** conversations and private **Memory Notes**.

### 1.2 Role, Mood & Campus Deep-Link Selection
- **Intent Role (Switchable every search):**
  - `Talker` (matches with `Listener`)
  - `Listener` (matches with `Talker`)
  - `Mutual` (matches with `Mutual`)
- **Mood / Topic Tags:** Up to 3 per search: *Can't Sleep*, *Overthinking*, *Exam Stress*, *Hostel / Away from Home*, *Need to Vent*, *Just Company*, *Work / Study Stress*, *Relationship / Family*, *Feeling Down*, *Quiet Distraction*.
- **Campus Topic Deep-Links:** Query parameters (`/?topic=exam-stress`, `/?topic=hostel-nights`, etc.) pre-select the matching topic automatically.
- **Context Prompt:** Optional 1-line note (max 160 characters) shown to the matched partner at the start of the chat.

### 1.3 Real-Time 1-on-1 Matching, Chat & Hearth Companion
- **Queue & Matching Engine:** Pairs compatible roles in real time, prioritizing overlapping mood tags and longest wait time.
- **Hearth AI Companion Fallback:** If no human match is found within 9 seconds for a `Talker` or `Mutual`, transparently connect them with **Hearth** (featuring an `i` info popover, dismissible 2–3 line transparency banner, pre-typing reflection status, and natural typing delays).
- **Private Memory Notes:** Only accessible to Hearth and the logged-in user (viewable, editable, and clearable in the *Memory & History* drawer; never shared with human matches).
- **Text-Only Messaging:** Instant delivery (max 1000 chars), timestamps, typing indicators, Icebreaker helper, and graceful partner-left handling.
- **Post-Session Lantern Cards:** Client-side downloadable PNG cards (9:16 Story & 1:1 Square) with zero personal info, plus a top-right `×` (*Back to chat*) option on post-chat prompts.

### 1.4 Anti-Skip & 10-Category Safety Guardrails
- **Rapid-Skip Cooldown:** If a user leaves 2 human chats in a row within <30 seconds, apply a 20-second cooldown before re-queuing.
- **Abuse & Solicitation Filter:** Server-side blocking of explicit sexual or gender-hunting solicitation (`m or f`, `are you a girl/boy`, etc.).
- **10-Category Risk & De-Escalation Engine:** Detects `self_harm` (including typos), `hopelessness_goodbye`, `harm_to_others`, `dangerous_weapons`, `overdose_substance`, `domestic_abuse`, `extreme_anger`, `revenge_retaliation`, `eating_disorder`, and `panic_attack` (plus follow-up yes/no traps), surfacing compassionate de-escalation responses and free crisis helpline banners.
- **Report & Block:** One-tap "Report" menu in human chats that ends the session, logs an anonymized report, and prevents immediate re-matching.

---

## 2. Non-Functional Requirements
- **100% Free to Use:** No paywalls, coins, ads, or premium tiers.
- **Responsive Design:** Adapts cleanly across 320px small mobile, standard phones, tablets, laptops, and large monitors (`100dvh` safe height, mobile rename/dimmer bar, desktop sidebar).
- **Warm Lantern Accessibility:** Adjustable personal **Lantern Light Dimmer** (`0%–100%`), cursor lantern glow, `prefers-reduced-motion` support, and clear landing-page onboarding sections (*How It Works*, *About Us*, *Campus Links*, *Quick Answers*).
- **Security:** Salted `scrypt` password hashing, `HttpOnly` session cookies (`Secure` over HTTPS), 64 KB JSON body cap, per-IP auth rate limiting, and HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

---

## 3. Future Roadmap (Post-v1.0)
- **Phase 2:** PostgreSQL database migration for multi-instance cloud scaling, Trusted Listener karma, and **Google OAuth** ([FUTURE_GOOGLE_OAUTH.md](FUTURE_GOOGLE_OAUTH.md)).
- **Phase 3:** Small Group **Campfire Rooms** (3–5 users) with topic hosting.
- **Phase 4:** Creator & Community Embeds ([FUTURE_CREATOR_EMBEDS.md](FUTURE_CREATOR_EMBEDS.md)).
