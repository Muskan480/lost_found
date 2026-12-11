# CampusFind — Verified Campus Lost & Found

CampusFind is a mobile-first Lost & Found web application built for **Presidency University** (configurable via `src/config.ts`) that solves campus lost-item recovery with privacy-preserving verification questions, Security Desk custody tracking, Smart Match suggestions, and 6-digit handover confirmation.

## Key Features
- **College-Verified Access**: Sign-up restricted to allowed campus email domains (`@college.edu.in`) in UI, Postgres trigger, and Supabase `hook_before_user_created`.
- **One-Click Judge Demo Logins**: Enabled via `VITE_SHOW_DEMO_LOGINS=true` (`Aarav`, `Meera`, `Security Desk`). Automatically runs in local `"Demo data"` mode when Supabase env vars are omitted.
- **4-Step Report Wizard**: Draft autosave, client-side image compression (`browser-image-compression`), good vs. easily-guessed question tips, and automatic **ID Card privacy shielding** (private bucket + signed URLs).
- **Premium Claim Verification Flow**: 3-step bottom-sheet/modal verification, side-by-side poster review (`Claimant's Answer` vs `Expected Answer`), max 3 attempts, 5-step progress stepper, contact reveal *only* after approval, and 6-digit handover code verification with role reversal on Lost posts.
- **Smart Match (`src/lib/matching.ts`)**: Scores opposite-type items by category, campus location, 3-day date proximity, and keyword overlap, notifying posters and surfacing `"Possible Matches"` with human-readable reasons.
- **Security Desk Console (`/security`)**: Dedicated staff workflow to log received items (`Held at Security Desk` trust badge) and verify 6-digit handover codes.
- **Home Impact Strip**: Live reunited count, active reports, average return time, and top 3 lost-item hotspots.

## Architecture

```mermaid
flowchart TD
  UI["React 19 + Tailwind v4 UI"] --> API["src/lib/api/index.ts (CampusFindApi)"]
  API -->|"No Supabase env"| Demo["DemoCampusFindApi (localStorage + SVG artwork)"]
  API -->|"Supabase env set"| Supa["SupabaseCampusFindApi"]
  Supa --> Auth["Supabase Auth + Before User Created Hook"]
  Supa --> DB["Postgres + Strict RLS + SECURITY DEFINER RPCs"]
  Supa --> Storage["Storage: item-photos (public) & private-proofs (signed URLs)"]
  Supa --> RT["Supabase Realtime (notifications)"]
```

## Quick Start (Demo Mode — Zero Setup)
```bash
npm install
npm run dev
```
Open `http://localhost:5173`. Without `.env`, CampusFind runs automatically in **Demo data** mode with 3 demo users, 25 seeded items, 6 claims, and notifications.

## Supabase Production Setup
1. Copy `.env.example` to `.env` and fill in your project values:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   VITE_SHOW_DEMO_LOGINS=true
   ```
2. Open the **Supabase SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
3. In **Supabase Dashboard -> Authentication -> Hooks**, register `public.hook_before_user_created` as the **Before User Created** hook.
4. Seed demo users & sample data (uses `SUPABASE_SECRET_KEY` server-side only; never expose it with `VITE_`):
   ```bash
   VITE_SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm run seed
   ```
5. Verify RLS security boundaries against your live project:
   ```bash
   VITE_SUPABASE_URL=... VITE_SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SECRET_KEY=... npm run verify:rls
   ```

## Scripts
- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check and build production bundle + PWA service worker
- `npm run lint` — Run `oxlint`
- `npm test` — Run Vitest unit & security assertion suites
- `npm run seed` — Seed Supabase demo accounts and items (server-side)
- `npm run verify:rls` — Prove RLS prevents secret leaks, self-approval, and non-college signups

## 3-Minute Hackathon Demo Script
1. **Home & Impact (0:00–0:30)**: Open `/` on mobile (`375px`) and desktop (`1280px`). Highlight the search hero, Impact Strip hotspots, and 1-click **Aarav** demo login.
2. **Report with Privacy & Security Desk (0:30–1:15)**: Tap **+ Report**, post a Found item with a compressed photo, private identifying mark, verification question, and **Security Desk** handover. Show Smart Match surfacing on the detail page.
3. **Security Desk Custody (1:15–1:40)**: Switch to **Security Desk**, open `/security`, and click **Mark Received** so the item earns the **Held at Security Desk** badge.
4. **Claim & Review (1:40–2:30)**: Switch to **Meera**, search for the item in `/browse`, click **This is mine**, and submit the 3-step verification claim. Switch back to **Aarav**, inspect the side-by-side answer in **Claims to review**, and click **Approve Claim**.
5. **6-Digit Handover & Celebration (2:30–3:00)**: Switch to **Meera** to show her 6-digit handover code, then switch to **Security Desk**, enter the code, and watch the status flip to **Returned** with the celebration banner and updated Home impact stats.

## Deployment
Ready for static SPA hosting on **Vercel** (`vercel.json`) or **Netlify** (`netlify.toml`). Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SHOW_DEMO_LOGINS` in your hosting environment variables.
