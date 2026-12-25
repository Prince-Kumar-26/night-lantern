# Future Feature (On Hold): Google OAuth + Personal Accounts

**Status:** On Hold (Planned for a later release when ready to configure Google Cloud Console credentials).

---

## 1. Goal
Support **1-click Google Sign-In** alongside the existing **Username / Password** accounts so users can choose whichever feels more trustworthy or private—while sharing the exact same `nl_session` cookie, `display_name`, **Memory Notes**, and **Saved Hearth Chats**.

---

## 2. Planned Technical Implementation (Pick Up From Here)
1. **Environment Variables (`.env.local`):**
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REDIRECT_URI` (e.g. `http://localhost:3000/api/auth/google/callback`)
2. **Database Schema (`src/server/db.ts`):**
   - Add `auth_provider TEXT NOT NULL DEFAULT 'local'` (`'local' | 'google'`) and `google_id TEXT UNIQUE` to `users`.
   - Make `password_hash` nullable for Google-created accounts.
3. **API Routes (`src/server/apiRouter.ts`):**
   - `GET /api/auth/google`: Redirects to Google OAuth 2.0 consent screen with CSRF `state` cookie.
   - `GET /api/auth/google/callback`: Exchanges `code` for ID token/profile, finds or creates the user with an anonymous default `display_name` (never exposing their real Google name in chats), creates an `nl_session` cookie, and redirects to `/`.
4. **UI (`src/components/AuthModal.tsx`):**
   - Add a **"Continue with Google"** button above the existing Username/Password form.
