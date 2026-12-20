# Lasic Agency — real-estate website (Trogir & Okrug, Croatia)

**Start every session by reading `PLAN.md`** (status, the “Right now” handoff, decisions, next steps, open questions, work log). **End every session by updating it**: status table, “Right now”, decisions with dates, work-log entry. The owner relies on it to follow progress across chats.

## Stack
- Next.js 16 (App Router, `src/proxy.ts` instead of middleware) + Payload CMS 3.97 (admin at `/admin`), Tailwind 4 + shadcn-style components. Forked from Payload’s `website` template.
- DB: SQLite locally (`lasic-agency.db`), Postgres (Neon) when `DATABASE_URL` starts with `postgres://`. Photos: local `public/media/`; Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set; S3/R2 when `S3_BUCKET` is set (wins).
- Languages: `hr` (default), `en`, `de`. Every public URL is `/{locale}/…`.

## Commands
```bash
npm install
node --no-deprecation node_modules/next/dist/bin/next dev -p 3000   # dev server (see gotcha below)
npm run seed:properties        # 8 locations + 12 DEMO listings (HR/EN/DE) + 42 sample photos; idempotent
npm run build:map              # rebuild public/map/trogir-okrug.svg from OpenStreetMap (--fresh to re-download)
npm run build:brand            # logo + share picture from brand/LA-logo.png, tab icons from brand/tab-icon.png → public/brand/, public/favicon.ico
npm run generate:types         # after any collection change
npm run migrate:create -- name # after any collection change: Postgres migration for hosting (commit it)
S3_BUCKET=x npx payload generate:importmap   # after adding admin components (dummy env includes the hosted upload component;
                                             # existing entries such as the Blob handler are kept. A Blob run needs a token shaped
                                             # like BLOB_READ_WRITE_TOKEN=vercel_blob_rw_x_x — plain "x" throws)
npx tsc --noEmit -p tsconfig.json            # type check (npm run lint is broken in the template’s ESLint setup)
```

## Where things are
- Collections: `src/collections/Properties/index.ts`, `Locations.ts`, `Media.ts` (has `credit`, `creditUrl`).
- Search state ⇄ URL ⇄ Payload query: `src/lib/properties/search.ts` (`parseSearch`, `toQueryString`, `buildWhere`, `sortFor`). Options/sorts: `options.ts`. Formatting (per locale): `format.ts`.
- Pages: `src/app/(frontend)/[locale]/properties/page.tsx` (search, list/map), `[slug]/page.tsx` (listing).
- i18n: `src/i18n/config.ts` (`localePath`, `fill`, `plural`, `pickLocale`), dictionaries `src/i18n/messages/{en,hr,de}.ts` (`en.ts` defines the type — add every key to all three).
- Map: `src/lib/map/area.ts` (`CORE_BOUNDS` = agency area and zoom reference, `MAP_BOUNDS` = extent of the map file, `project`), `src/scripts/build-map.ts`, `src/components/map/{AreaMap,usePanZoom,DirectionsLinks}.tsx`, `src/lib/map/{links,position,parseCoordinates}.ts`. Admin picker: `src/components/admin/LocationPicker.tsx`.
- Sample data: `src/scripts/seed-properties.ts`, photos `src/scripts/seed-data/photos.ts` (downloads to `.cache/seed-photos/`).
- Agency details/placeholders: `src/config/site.ts`. Logo: master `brand/LA-logo.png`, generated files in `public/brand/` (never edit those by hand), `src/components/Logo/Logo.tsx`, admin `src/components/admin/Brand.tsx`.

## Conventions
- Internal links always via `localePath(locale, '/path')`; server components get text from `getMessages(locale)`, client components receive the strings they need as props.
- Listing text fields (`title`, `summary`, `description`, `streetView.caption`) are localized; everything else is shared. Fallback language: Croatian.
- Prices per m² are stored on save (`computePricePerM2` hook). Search text (all languages, accent-free) is stored on save (`buildSearchText` hook).
- Directions links are generated from the pin (`publicPosition` respects the per-listing `exactLocation` setting). Never ask agents to type links.
- Admin components can’t use the site’s Tailwind classes: use inline styles + Payload CSS variables (`--theme-elevation-*`).
- Photos from Creative Commons need `credit` + `creditUrl`; listing pages show credits. Never reuse other agencies’ photos.
- Accessibility: real buttons/links, aria-labels on icon buttons, focus rings, text contrast ≥ 4.5:1.

## Gotchas (learned the hard way)
- **Payload hooks:** a nested Local API call that gets `req` overwrites `req.locale` — save and restore it (see `buildSearchText`).
- **Upload URLs with `select`/`populate`:** Payload builds `url` from `filename` — select both (also inside `sizes.<name>`), or `url` comes back empty.
- **Hosted DB:** never run Payload scripts against Neon without `push: false` (set in the Postgres adapter) — a dev push makes deploys stop at a migrate prompt. Vercel Blob stores must be **public**. Media URLs from Blob already contain `?prefix=…` (see `getMediaUrl`).
- **hasMany select filters:** use `{ field: { all: [...] } }`; an `and` of `in` returns nothing on SQL.
- **Map containers:** use `overflow-clip` (not hidden) or focus scrolls the box; in `usePanZoom` the initial view is read through a ref so callers can pass a new `focus` object each render.
- **Dev server:** the Claude app’s preview (`.claude/launch.json`) hangs because macOS hasn’t granted the app access to ~/Documents; run the server from Bash in the background instead, or the owner allows access in System Settings.
- **Local DB:** check for real users/content before deleting `lasic-agency.db`. Payload dev “push” can prompt on destructive schema changes — avoid by resetting only when the DB holds sample data.
- **Testing the admin:** if a temporary test admin is created (via `/api/users/first-register` on localhost), delete it afterwards so the owner still gets “create first user”.
- **OpenStreetMap Overpass:** `overpass.openstreetmap.fr` is tried first; the main server is often overloaded.
- **Map zoom:** zoom levels (`focus.zoom`, min/max) are relative to fitting `CORE_BOUNDS`, not the whole map file — so `MAP_BOUNDS` can grow without changing how maps look. Map downloads are cached per box in `.cache/`.
- Next.js rewrites `AGENTS.md` on `next dev`; keep it committed.
- `npm run migrate:create` asks a yes/no question when there are no schema changes and then waits — that means no migration is needed; stop it.
- Stop the dev server before `next build` (they share `.next`) and before switching git branches (it re-reads the config and may try to change the local database).

## Owner preferences
- Design: “A · Clarity” layout with “B”’s pill sort row; blue accent; modern 2–3-storey new-build look for imagery (like Croatian coastal “novogradnja” listings).
- Wants everything tracked in `PLAN.md`; prefers seeing options/previews before downloads or big changes; no paid hosting until commercial launch is decided (chose Vercel; Hobby is non-commercial — Pro at launch).
