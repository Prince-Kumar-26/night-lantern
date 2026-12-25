# Future Feature (On Hold): Creator & Community Embeds ("Need to talk tonight?")

**Status:** On Hold (Planned for a later release after core UI redesign & traffic growth).

---

## 1. Concept
Provide a lightweight **"Need to talk tonight?"** badge, link-in-bio button, and embeddable `/embed` widget for:
- Late-night Twitch / YouTube streamers signing off.
- Mental-health newsletters and blogs.
- Student / community Discord servers.

When a stream ends at 1 AM or a community thread closes, viewers often experience a sudden drop into loneliness. A single trusted link sends them straight to NightLantern's anonymous 1-on-1 matching.

---

## 2. Planned Technical Implementation (Pick Up From Here)
1. **New Route `src/app/embed/page.tsx`:**
   - Minimal, borderless version of `RoleOnboarding` (`Talker` / `Mutual` / `Listener` + optional mood).
   - Clicking **Find a Match** opens the full NightLantern chat in a new tab (`target="_blank"`) or transitions inside the iframe cleanly.
   - Allow iframe embedding on `/embed` only (override `X-Frame-Options: DENY` for `/embed` using `Content-Security-Policy: frame-ancestors *`).
2. **Creator Share Kit (`src/app/creators/page.tsx` or modal):**
   - Copy-paste HTML/Markdown badge snippet: `"Feeling lonely tonight? Talk anonymously for free -> NightLantern"`.
   - Copy-paste `<iframe>` embed snippet.
3. **Optional Source Tracking (Privacy-Safe):**
   - Support `?ref=creator_name` purely for aggregate visit counts (never tied to user chats or handles).

---

## 3. Pros & Cons Noted
- **Pros:** Free, high-intent traffic from communities that already trust the creator.
- **Cons:** Requires outreach to creators/admins and ensuring server capacity if a large creator links it at once.
