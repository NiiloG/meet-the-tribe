# Meet the Tribe

Community-led travel site: guests book stays and tours directly with Indigenous host communities (Amazonia/Colombia live, Kenya coming soon). Live at meetthetribe.org (redirects to www.meetthetribe.org), deployed on Vercel from `main`.

## Stack

- Next.js 15 App Router + Turbopack, React 19, TypeScript
- Tailwind CSS v4 (CSS-first config in `src/app/globals.css`)
- Supabase (Postgres, Auth, Storage) via `@supabase/ssr`
- Leaflet / react-leaflet for maps
- EN/ES i18n: strings in `src/lib/i18n.ts`, current language in `src/context/LocaleContext.tsx` (persisted to `localStorage` key `mtt-lang`)

## Commands

- `npm run dev` — local site at http://localhost:3000
- `npm run build` — production build (same as Vercel); run before pushing anything risky
- `npx tsc --noEmit` — type check

On this Windows machine Node lives in `C:\Program Files\nodejs` and the GitHub CLI in `C:\Program Files\GitHub CLI`.

## Layout

- `src/app/page.tsx` — homepage (globe + community cards)
- `src/app/[community]/page.tsx` — community pages, e.g. `/amazonia` (renders `components/CommunityPage.tsx`)
- `src/app/about` — about page
- `src/app/es/personal/*` — staff area (Spanish): login, `activar` (guide account activation), `panel` (guide dashboard), `admin` (admin panel). `/panel` and `/admin` are protected in `src/middleware.ts`.
- `src/app/api/invite-guide`, `src/app/api/set-guide-password` — server routes that use the service-role key
- `src/components/admin/*` — admin/guide management UI (tours, gallery, guides, locations, reordering)
- `src/lib/supabase/browser.ts` / `server.ts` — Supabase clients
- `src/lib/imageUpload.ts` — uploads are compressed in the browser to WebP (full 2000px + 400px thumb) before going to Storage

## Database

- Schema lives in `supabase/migrations/` (numbered `001`–`025`). There is no Supabase CLI link set up; migrations have been applied by pasting them into the Supabase SQL editor.
- When adding a migration, also apply it to the live project, or the site will query columns that don't exist (PostgREST returns 400 `42703`).
- Roles: `profiles.role` is `admin` or `guide`; RLS policies use `current_user_role()`.

## Secrets

- `.env.local` (gitignored, never commit) holds `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`. Template: `.env.local.example`. Same values are set in Vercel → Settings → Environment Variables.
- The service-role key bypasses RLS: only use it in server code (`src/app/api/*`), never in client components.

## Notes

- `README (new).md` and `Meet the Tribe - Site.dc.html` are the original design handoff from Claude Design, kept for reference.
- Search for `Video slot` to find placeholders where real media should go.
