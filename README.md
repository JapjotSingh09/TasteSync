# TasteSync

**Two People. 20 Choices. One Connection.**

A complete PS06 "Taste Test" application with two persistence modes:

- **Local demo (default):** no credentials needed, everything in `localStorage`. Fully unchanged from Phase 1.
- **Cloud mode (Phase 2):** Supabase-backed, anonymous-login, multi-device sessions with strict Row Level Security.

The UI, 20 questions, charts, animations and `calculateMatch.ts` algorithm are shared by both modes.

---

## 1. Quick start (local demo)

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. With no `.env.local`, cloud mode is disabled and the original flow works exactly as before.

Production build:

```bash
npm run build
npm run preview
```

---

## 2. Supabase setup (cloud mode)

1. Create a Supabase project.
2. In **Authentication → Providers**, enable **Anonymous Sign-Ins**. (No email/password or OAuth provider is required.)
3. In **Project Settings → API**, copy the **Project URL** and the **anon / publishable key**.
4. Copy `.env.example` to `.env.local` and fill in:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-anon-key
   ```

   Never put a service-role key in a `VITE_` variable — it would be bundled into the browser code.
5. Apply migrations, in order:

   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_functions.sql`

   Either paste them into the Supabase SQL editor, or with the CLI:

   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```
6. Restart the dev server. The landing page now shows an extra **"Have an invite code? Join here"** link, and Settings shows **Cloud mode · Supabase**.

---

## 3. Database architecture

| Table | Purpose |
| --- | --- |
| `profiles` | One row per Supabase auth user (anonymous users included). |
| `comparison_sessions` | Session UUID, unique 8-character invitation code, both names, status, timestamps. |
| `comparison_participants` | Person A / Person B slot per session, unique per `(session_id, slot)` and `(session_id, profile_id)`, progress index, `submitted_at`. |
| `ratings` | One row per `(participant, question)`; 20 allowed question IDs and ratings 1–5 enforced by CHECK constraints. |
| `comparison_results` | Insert-only authoritative scores, exact-match count, average difference, both rating maps and a server summary. |

All primary keys are UUIDs; all child tables cascade-delete with the session; indexes cover profile, session and participant lookups.

### Security model

- Anonymous sign-in gives each browser a real `auth.uid()`; all RPCs derive the participant from it. **Client-supplied participant IDs, submitted flags and scores are never accepted.**
- RLS: profiles are own-only; sessions/participants are visible only to members; `ratings` are selectable **only by their owner**; `results` are selectable only by members of a completed session.
- Writes happen exclusively through `SECURITY DEFINER` functions with a pinned `search_path`:
  `create_comparison_session`, `join_comparison_session`, `get_comparison_session_state`,
  `save_rating`, `save_progress`, `get_my_ratings`, `submit_ratings`,
  `get_comparison_results`, `delete_comparison_session`.
- `submit_ratings` re-validates all 20 IDs and integer values server-side, prevents modification after submission, and computes the result with the **same formula** as the client (`100 − (Σ|diff| / (n×4)) × 100`, rounded).
- `get_comparison_results` returns `null` until both participants have submitted. The other person's individual ratings never appear in any pre-completion response.
- The client rebuilds the full `MatchResult` with the unchanged `calculateMatch.ts` and cross-checks it against the server scores before showing the dashboard.

### Cloud user journey

1. Person A enters both names → a unique invite code is shown.
2. Person B opens the app on another device → **Join here** → enters code and name.
3. A's screen automatically advances to rating; B waits until A submits.
4. Each answer is saved incrementally via `save_rating`; progress is saved via `save_progress`.
5. Finishing calls `submit_ratings`. The database validates and computes results.
6. Both devices poll securely and unlock the same dashboard/report automatically.
7. Settings → **Reset Comparison** deletes only the active cloud session. Local demo data is never touched; Settings also offers **Open local demo / Back to cloud session**.

---

## 4. Manual testing checklist — two browsers/devices

Use two different browsers or a normal + incognito window (separate anonymous identities are required).

- [ ] **Browser A:** landing shows join link and "private & synced". No console errors.
- [ ] **Browser A:** start comparison, enter `Alex` / `Sam`; an 8-character invite code appears; copy works.
- [ ] **Browser B:** open the app, click **Have an invite code? Join here**, enter the code and `Sam`.
- [ ] **Browser A:** automatically leaves the invite screen and shows Question 1 of 20.
- [ ] **Browser B:** shows "Almost there, Sam!" while Alex is still rating.
- [ ] Both browsers: rate all 20 items; refresh mid-way and confirm question index and own ratings are restored from Supabase.
- [ ] Confirm neither browser displays the other person's star ratings before both submit.
- [ ] **Browser A:** finishes all 20 → "You're all set, Alex!" waiting screen; no "I'm Ready" handoff on this device.
- [ ] **Browser B:** after A submits, rating screen unlocks; finish all 20.
- [ ] Both browsers: dashboard unlocks automatically with identical scores; bar/radar charts and report show all 20 comparisons.
- [ ] Try joining again with the same code in a third browser → "no longer accepting participants".
- [ ] Try joining twice from the same browser → "already hold a slot".
- [ ] Settings → Reset Comparison on one device → both devices return to landing/empty state after polling.
- [ ] Remove `.env.local`, restart, and confirm the original local demo (including old local data) still works.

---

## 5. Deployment

1. Apply both SQL migrations to the production Supabase project and enable anonymous sign-ins.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables in your host (Vercel, Netlify, Cloudflare Pages, GitHub Pages + Actions, or any static host).
3. Build with `npm run build` and publish `dist/`.
4. Configure the host's SPA fallback (all routes → `index.html`) if you add client-side routing later; the current app uses state-based screens only.
5. Verify the deployed URL with the two-browser checklist above.
6. Do **not** commit `.env.local`. Only `.env.example` is tracked.

---

## 6. Verification

Commands:

```bash
npm run build                          # TypeScript + production build
npm run lint                           # oxlint
npx --yes tsx tests/match.test.ts      # algorithm (7 checks)
npx --yes tsx tests/services.test.ts   # mocked Supabase services (12 checks)
node tests/e2e.mjs                     # local demo browser E2E (needs dev server + Chrome)
node tests/cloud-smoke.mjs             # cloud-mode UI with dummy env vars (graceful error state)
# database security checks, against a real Supabase DB:
psql "$SUPABASE_DB_URL" -f tests/database-security.sql
```

Status at hand-off:

- `npm run build` — passed.
- `npm run lint` — passed.
- `tests/match.test.ts` — passed (100% / 0% / 50% cases, independent category scores, insight ordering).
- `tests/services.test.ts` — passed with mocked clients (no network or credentials used).
- `tests/e2e.mjs` — local demo regression suite, executed and passed (14 checks, desktop); no console errors.
- `tests/cloud-smoke.mjs` — executed and passed with dummy credentials: cloud entry points render and a failed backend request shows a graceful error without uncaught exceptions.
- SQL files parse cleanly with `pgsql-parser`, but `tests/database-security.sql` was **NOT executed against a live database**: no Supabase project/credentials were available here. Run it yourself against a scratch Supabase database before claiming RLS verification. It rolls back all changes.

---

## 7. Project structure

```
src/
  lib/supabase.ts            # env-gated client, anon key only
  services/                  # authService, comparisonService, ratingService
  components/                # existing UI + Notice
  pages/                     # existing pages + InvitePage, CloudWaitingPage
  data/questions.ts          # unchanged 20 items
  utils/                     # calculateMatch (unchanged), storage, cloudStorage, animations
  types/index.ts
  App.tsx                    # dual-mode controller
  index.css                  # existing design system + small cloud-mode additions
supabase/migrations/         # 0001 schema, 0002 RLS + secure RPCs
tests/                       # algorithm, services, DB security SQL, local E2E
.env.example
```

## 8. Known limitations

- Both participants use anonymous identities; clearing browser data resets that device's identity.
- Invitation codes remain usable until someone joins; a host can reset to start over.
- `localStorage` in cloud mode holds only safe UI state plus a copy of **your own** answers for offline recovery; the server remains authoritative.
- The database security script requires a live Supabase instance and has not been executed here.
