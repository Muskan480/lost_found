# CampusFind — Agent Guidelines

## Tech Stack
- **Frontend**: React 19, Vite, TypeScript (strict, zero `any`), Tailwind CSS v4 (`@tailwindcss/vite`)
- **Routing & State**: React Router (`react-router-dom`), TanStack Query (`@tanstack/react-query`)
- **Forms & Validation**: `react-hook-form` + `zod` (`@hookform/resolvers`)
- **UI & Utilities**: `lucide-react`, `sonner`, `date-fns`, `browser-image-compression`
- **Testing**: Vitest + Testing Library
- **Backend**: Supabase (Auth, Postgres with RLS & `SECURITY DEFINER` RPCs, Storage, Realtime)

## Folder Structure
- `src/config.ts`: Single source of truth for college name, allowed email domains, campus locations, security pickup point, categories, and statuses. Never hard-code these elsewhere.
- `src/types/`: Shared TypeScript interfaces and domain types (no `any`).
- `src/lib/`:
  - `api/`: Typed `CampusFindApi` interface (`types.ts`), `demoApi.ts`, `supabaseApi.ts`, and runtime selector (`index.ts`).
  - `illustrations.ts`: Offline category SVG data URLs.
  - `matching.ts`: Pure Smart Match scoring function (Phase 3).
- `src/hooks/`: Auth provider/hook and TanStack Query hooks.
- `src/components/`: Small, focused, reusable UI components.
- `src/pages/`: Route-level page components.
- `supabase/`: SQL schema, RLS policies, RPCs, and Auth hooks (Phase 4).
- `scripts/`: Server-side seed and security verification scripts (Phase 4).

## Conventions
- UI components must talk **only** to `src/lib/api` (never directly to Supabase or localStorage).
- Strict TypeScript: no `any`, handle nullable/optional fields explicitly.
- Keep components small, accessible (labels, focus rings, AA contrast, alt text), and mobile-first (`375px` and `1280px`).
- Run `npm run build`, `npm run lint`, and `npm test` before finishing any phase.
- **Never commit or print secrets** (`SUPABASE_SECRET_KEY`, `.env`, API keys). Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SHOW_DEMO_LOGINS` belong in client env.
