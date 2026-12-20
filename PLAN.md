# Lasic Agency — project plan & work log

Real-estate website for an agency focused on **Trogir and Okrug** (Čiovo), Croatia.
This file is the source of truth for what's done, what's next, and what's decided. Update it at the end of every work session.

_Last updated: 2026-12-20 (session 2)_

---

## 1. Where we are

| Area | Status |
|---|---|
| Project setup (Next.js 16 + Payload CMS 3.97, SQLite for local dev) | ✅ Done |
| Data model: Properties + Locations | ✅ Done |
| Admin: add / edit / delete / draft / publish listings | ✅ Comes with Payload (needs first admin user, see "Run it") |
| Search page `/{hr,en,de}/properties`: filters, sorting, pagination | ✅ Done, verified in browser |
| Listing page `/{hr,en,de}/properties/[slug]` | ✅ Basic version done, with location map |
| Languages: Croatian (default), English, German | ✅ Site text, URLs, formatting, listing content; texts need a native-speaker check |
| Hosting: Vercel + Neon Postgres + Vercel Blob (or Cloudflare R2) | 🟡 Code ready, production build passes; owner’s Vercel setup pending (see §6) |
| Custom area map (Trogir + Čiovo + Okrug) | ✅ Own map from OpenStreetMap data; List/Map toggle on search, map on listing page |
| Directions links (Google Maps / Apple Maps) | ✅ In the map card and on the listing page, made automatically from the pin |
| Admin: set a listing’s position | ✅ Click on our map, paste coordinates or a Google/Apple Maps link, or use the settlement centre |
| Exact vs approximate location per listing | ✅ “Show the exact location” setting (on by default) |
| Street view (one outside view per building) | 🟡 Data fields + display done; map link and 360° later |
| Sample photos for the DEMO listings | ✅ 42 openly licensed photos (Unsplash + Wikimedia Commons), credited on listing pages |
| Brand: name **Lasić Agency** + logo | ✅ Logo in header, footer, share picture and admin (from `brand/LA-logo.png`); browser tab icon = the sun without lettering (`brand/tab-icon.png`), 2026-12-20 |
| Real photos, contact details | ❌ Waiting on agency (see §8 Open questions) |
| Swipeable photos (cards + listing gallery + full-screen viewer) | ✅ Done, verified on desktop and phone width |
| GitHub repository | ✅ Private: https://github.com/vstrah00/lasic-agency (`main` + `feat/property-search`) |

Branch: everything is merged into **`main`** (PR #1 and PR #2, 2026-12-20). Start new work on a new branch from `main`.

### Right now (handoff — read this first in a new chat)

_Updated 2026-12-20, end of session 2 (PR #2 merged)._

0. **Session 2 — DONE, merged into `main`** (PR #2, merge commit d74c116): Lasić Agency logo + tab icons (`npm run build:brand`), header/footer always dark, logo without repeated name; phone/tablet polish (sticky toolbar, full-screen filters, sideways type chips, pull-up list sheet over a tall map, price under listing titles); map file extended north/south with zoom measured against the core area; pin card with photo, animation and auto-pan. Production build passes (built in a separate copy so the owner's dev server kept running); no database migration needed. **Next:** owner connects Vercel (§6 steps 2–6: the GitHub repo has no Vercel deployments yet); the first deploy will build this `main`. `brand/tab-icon.jpg` is unused and left uncommitted for the owner to delete.
1. **Swipeable photos — DONE.** Cards: `CardPhotos.tsx` (swipe, hover arrows, dots, up to 6 photos). Listing page: `ListingGallery.tsx` (phones: swipe strip with “3 / 7”; desktop: 1+4 grid, “+N”, “Show all N photos”; full-screen `<dialog>` viewer with swipe, ← →, Esc, credit caption, page scroll locked while open).
2. **GitHub + Vercel — code ready, waiting on the owner's accounts**
   - ✅ Git author set repo-locally: “Vito Strahinjic” with GitHub no-reply email `92402027+vstrah00@users.noreply.github.com`.
   - ✅ Private repo https://github.com/vstrah00/lasic-agency; pull request #1 `feat/property-search` → `main` **merged** 2026-12-20.
   - ✅ Vercel Blob photo storage supported (on when `BLOB_READ_WRITE_TOKEN` is set and no `S3_BUCKET`); Neon via Vercel Storage sets `DATABASE_URL`. No schema change needed.
   - ✅ First local production build passes (`next build`, 2026-12-20).
   - ✅ `SITE_NOINDEX=1` env switch keeps a test deployment out of search engines.
   - ⏳ Owner: follow §6 “Steps only you can do” from step 2 (import repo in Vercel, add secrets, add Neon + Blob, redeploy, create admin).
   - Owner was told: Vercel’s free Hobby plan is for non-commercial use; Pro (~$20/month) once the site serves the agency. Netlify free allows commercial use. Owner chose Vercel.
3. After that: §5 below.

---

## 2. Run it

```bash
npm install
npm run dev                 # http://localhost:3000 → /hr, /en or /de (browser language) → /properties
npm run seed:properties     # 8 real locations + 12 SAMPLE listings in HR/EN/DE (DEMO-xxx) + 42 sample photos; safe to re-run
npm run build:map           # rebuild public/map/trogir-okrug.svg from OpenStreetMap (add --fresh to re-download)
npm run build:brand         # logo + share picture from brand/LA-logo.png, tab icons from brand/tab-icon.png (re-run after a new version)
```

- Admin: http://localhost:3000/admin. The first visit asks you to create the first admin user. Switch the content language (Hrvatski / English / Deutsch) at the top of a listing.
- Local database: `lasic-agency.db` (SQLite, git-ignored). Delete it to start fresh, then re-seed.
- Uploaded photos live in `public/media/` locally (git-ignored). Sample photos are downloaded once into `.cache/seed-photos/` (git-ignored) and re-used by later seeds.
- After changing any collection: `npm run generate:types`, then `npm run migrate:create -- <short-name>` (creates the Postgres migration for hosting; commit it).
- After adding admin components: `S3_BUCKET=x npx payload generate:importmap` (the `S3_BUCKET` makes sure the hosted photo-upload component is included; the generator keeps entries already in the file, so the Vercel Blob one stays).
- If `npm run dev` hangs with no output from the Claude app's preview, macOS is blocking access to the Documents folder. Allow it in the macOS prompt (System Settings › Privacy & Security › Files and Folders), or run from a normal terminal.

---

## 3. Decisions (and why)

| Date | Decision | Why |
|---|---|---|
| 2026-12-20 | Design **A (“Clarity”)** layout with **B’s sort row** (pill buttons) | User’s choice from the design canvas |
| 2026-12-20 | Fork **Payload CMS website template**, not a real-estate repo | Real-estate repos on GitHub are toy projects; Payload gives a full admin (CRUD, roles, drafts, uploads) for free |
| 2026-12-20 | **shadcn/ui + Tailwind** for UI | Ships with the template; we own the component code |
| 2026-12-20 | **SQLite** locally | No Docker/Postgres on the dev Mac; zero setup. Production DB still to decide (see Open questions) |
| 2026-12-20 | **No Google Maps / map plugin.** Our own detailed map of Trogir + Okrug from OpenStreetMap data | Only one small area matters; no API keys, no per-view fees, full control of the look |
| 2026-12-20 | **Street view = one fixed outside view per building** (photo if finished, render if not); no walking around | User’s requirement; simple and cheap to produce |
| 2026-12-20 | All filters live in the **URL** | Searches can be shared/bookmarked; works without JavaScript; good for SEO |
| 2026-12-20 | **Price per m²** stored on save (not computed at query time) | Fast sorting/filtering on it |
| 2026-12-20 | **Bedrooms** (not “rooms”) | Standard for the coastal / foreign-buyer market. Easy to add “rooms” if the agency prefers |
| 2026-12-20 | Sold listings are hidden from search | Can add a “Recently sold” view later |
| 2026-12-20 | **Hosting: Vercel** (Frankfurt) + **Neon Postgres** (EU) + **Cloudflare R2** for photos | Vercel is the best-tested home for Payload; Neon and R2 are not tied to Vercel, so moving hosts later (e.g. Netlify) is easy |
| 2026-12-20 | **No hosting costs before launch.** Develop locally; if a private test site is needed, use Netlify’s free plan (commercial use allowed). Switch to Vercel Pro (~$20/month) when the site goes public | Vercel’s free Hobby plan is non-commercial only |
| 2026-12-20 | SQLite locally, Postgres when hosted, switched automatically by `DATABASE_URL` | No Postgres install needed on the dev Mac. Both tested to give identical search results |
| 2026-12-20 | Search box ignores accents and capitals (“ciovo” finds “Čiovo”) | Foreign buyers type without Croatian letters |
| 2026-12-20 | **Map = one static SVG built from OpenStreetMap** (coastline, buildings, roads, beaches, land use) with our own pan/zoom component | No tile server, API key or per-view cost; works offline; same look everywhere. Rebuild when the area changes (`npm run build:map`) |
| 2026-12-20 | **Map file covers more than the agency's area**: core Trogir–Čiovo–Okrug box (`CORE_BOUNDS`) plus land to the north (Split airport, Kaštela, hills) and sea to the south (`MAP_BOUNDS` 43.432–43.592 N); 14k buildings, 1.87 MB (≈ 685 KB compressed). Zoom levels are measured against the core box | Owner wanted a tall, full-screen map on phones; a portrait screen needs real map above and below the coast. Measuring zoom against the core keeps desktop, listing pages and the admin picker exactly as they were |
| 2026-12-20 | Phone map view: page heading hidden (still read by screen readers), toolbar right under the header, map `100svh − 20rem` tall with the list peeking below | Map gets most of the screen on load; the count is on the list handle |
| 2026-12-20 | Map data comes from the public Overpass servers; the French one (`overpass.openstreetmap.fr`) is tried first | The main German server was overloaded and two mirrors were broken on 2026-12-20 |
| 2026-12-20 | **Languages: Croatian (default), English, German** with the language in the URL (`/hr/…`, `/en/…`, `/de/…`) | Separate URLs per language are what search engines need. First visit picks the browser language (Bosnian/Serbian → Croatian); the choice is remembered in a cookie |
| 2026-12-20 | Listing **title, summary, description, street-view caption** are translatable; everything else (price, sizes, features…) is shared. Missing translations fall back to Croatian | Agents fill in numbers once; only words need translating |
| 2026-12-20 | One slug per listing for all languages | Simpler links; language-specific slugs can come later if SEO needs them |
| 2026-12-20 | Site text lives in our own dictionaries (`src/i18n/messages`), no i18n library | Only three languages and a small site; avoids another dependency |
| 2026-12-20 | Language selector = dropdown with flags (🇭🇷 Hrvatski, 🇬🇧 English, 🇩🇪 Deutsch); flag images from flag-icons (MIT) in `public/flags/` | User request; image flags look the same on every system (emoji flags don’t show on Windows) |
| 2026-12-20 | **Directions links are generated from the pin**, never typed: Google `google.com/maps/dir/?api=1&destination=lat,lng`, Apple `maps.apple.com/directions?destination=lat,lng` | No extra work for agents; both open the phone’s maps app with a route from the visitor’s location |
| 2026-12-20 | **Per-listing “Show the exact location”** (default on). Off → website pin, directions and map point to the settlement centre, street address hidden, “exact address on request” note | Agencies often don’t publish the exact spot so buyers can’t bypass them |
| 2026-12-20 | Admin location picker reuses the website map and its pan/zoom code (`usePanZoom`) | One map to maintain; agents see exactly what visitors will see |
| 2026-12-20 | **Sample photos:** modern 2–3-storey new builds (style reference: typical Croatian coastal “novogradnja” listings) from **Unsplash** (free licence) + real local views of Okrug/Čiovo from **Wikimedia Commons** (CC BY/BY-SA/public domain). Not used: mint.gg 3D cutouts (generic, non-Dalmatian), other agencies’ photos (copyrighted) | Authentic look for the demo without licence risk |
| 2026-12-20 | Photos have **Credit** + **Credit link** fields; listing pages show “Photos: …” under the gallery | Creative Commons requires attribution; agencies also need it for photographers’ work |
| 2026-12-20 | **Brand name “Lasić Agency”** (with ć), taken from the logo the owner supplied | The logo spells it that way |
| 2026-12-20 | Logo files are **generated** from one master (`brand/LA-logo.png`) by `npm run build:brand` (crop, tab icons, iPhone icon, share picture) | A new logo version = replace one file and re-run; no hand-made copies drifting apart |
| 2026-12-20 | Header/footer show **the logo alone** (no name in text next to it); the logo's alt text “Lasić Agency” names the home link. Footer: logo + tagline | Owner found logo + name “double”. (First version had the name in text beside the logo) |
| 2026-12-20 | **Phones/tablets (< 1024 px):** one sticky toolbar (Filters · sort dropdown · Map/List), filters as a full-screen panel with a live “Show N properties” button, type chips in one sideways-scrolling row, map edge to edge at the area's own shape (5:4) | Owner found the stacked controls and the map/filter placement poor on phones; the first result used to start ~700 px down, now ~340 px. Desktop keeps the sidebar and B's pill sort row |
| 2026-12-20 | **Phone map view = pull-up list sheet**: the map stays under the toolbar and the results slide up over it as you scroll (rounded sheet with a handle “12 nekretnina”; tapping the handle jumps between list-over-map and map). Built on normal page scrolling, no custom drag gesture | Owner picked it from three options (cards on the map / pull-up sheet / just smoother). Page scrolling keeps the phone's own scroll feel and stays accessible; the map keeps the area's shape (a full-height phone map would be mostly empty sea) |
| 2026-12-20 | **Map pin card:** compact (photo, place, title, price in one tappable row → listing; small Google/Apple Maps buttons), rises in / sinks out (200/150 ms, off with reduced motion), chosen pin grows slightly, and the map slides so the chosen pin is never hidden behind the card or cut off at an edge | Owner: popup needed a better animation and hid too much of the map; the old card with a big “View property” button was ~230 px tall on phones, now ~140–170 px |
| 2026-12-20 | Tall map boxes never zoom out past “map fills the height” | A strip of sea colour showed above the map on big phones |
| 2026-12-20 | Results map opens **framed on the results** (not the whole area) and re-frames when filters change; place names that would sit under a pin are hidden | Filtering to Okrug now zooms to Okrug; less empty sea, no names covered by pins |
| 2026-12-20 | Search page: **type chips always above the sort row** (no side-by-side on wide screens) | Owner's wish; side by side they wrapped unevenly |
| 2026-12-20 | **Header and footer always dark**, also in light mode (`data-theme="dark"` on both) | Owner didn't like the logo on white; it was designed for a dark background. Pages can no longer switch the header's theme (template's `useHeaderTheme` dropped from the header) |
| 2026-12-20 | **Tab icons use the sun from the logo** (`brand/tab-icon.png`, transparent), not the full logo | Owner supplied it (replaces the earlier `tab-icon.jpg` square, which owner found worse); with no lettering it stays clear at 16 px. iPhone home-screen icon: sun on white (iOS turns transparency black) |
| 2026-12-20 | Blue accent kept for now next to the sunset logo | Owner chose blue earlier; palette options matched to the logo can be shown on request |

---

## 4. What exists (code map)

| What | Where |
|---|---|
| Property fields | `src/collections/Properties/index.ts` |
| Locations (settlements, with real OSM coordinates) | `src/collections/Locations.ts` |
| Option lists (types, features, sorts, …) | `src/lib/properties/options.ts` |
| URL ⇄ filters ⇄ database query | `src/lib/properties/search.ts` |
| Search page | `src/app/(frontend)/[locale]/properties/page.tsx` |
| Listing page | `src/app/(frontend)/[locale]/properties/[slug]/page.tsx` |
| Filter sidebar (client) | `src/components/properties/FiltersPanel.tsx` |
| Sort row, type chips, active-filter chips, pager, phone Map/List button | `src/components/properties/ResultsControls.tsx` |
| Phone toolbar: Filters button + shared “panel open” state, sort dropdown | `src/components/properties/FiltersUI.tsx`, `SortSelect.tsx` |
| Phone map view: list sheet over the map | `src/components/properties/ResultsSheet.tsx` (+ sticky `#results-map` in the search page; `--map-inset` lifts the map's credit above the sheet) |
| Card + placeholder art | `src/components/properties/PropertyCard.tsx`, `PropertyPlaceholder.tsx` |
| Agency name / contacts / areas | `src/config/site.ts` |
| Sample data | `src/scripts/seed-properties.ts`, photo list + downloader `src/scripts/seed-data/photos.ts` |
| Database choice (SQLite / Postgres) | `src/payload.config.ts` |
| Photo storage (local / Cloudflare R2) | `src/plugins/index.ts` |
| Postgres migrations | `src/migrations/` |
| Hosting settings, environment variables | `vercel.json`, `.env.example` |
| Map area box + lat/lng → map position | `src/lib/map/area.ts` (`CORE_BOUNDS` = agency area, zoom reference; `MAP_BOUNDS` = what the map file shows) |
| Map builder (OpenStreetMap → SVG) | `src/scripts/build-map.ts` → `public/map/trogir-okrug.svg` |
| Map component (pan, zoom, pins, card) | `src/components/map/AreaMap.tsx` |
| Languages, browser detection, helpers | `src/i18n/config.ts` |
| Site text per language | `src/i18n/messages/{hr,en,de}.ts` |
| Language redirects (`/x` → `/hr/x`) | `src/proxy.ts` |
| Language switcher (flags dropdown) | `src/components/LocaleSwitcher.tsx`, flags in `public/flags/` |
| Pan/zoom logic shared by all maps | `src/components/map/usePanZoom.ts` |
| Directions buttons + link builders | `src/components/map/DirectionsLinks.tsx`, `src/lib/map/links.ts` |
| Exact pin or settlement centre | `src/lib/map/position.ts` |
| Admin map picker | `src/components/admin/LocationPicker.tsx` (+ `src/lib/map/parseCoordinates.ts`) |
| Logo master + generator | `brand/LA-logo.png` → `src/scripts/build-brand.ts` (`npm run build:brand`) → `public/brand/`, `public/favicon.ico` |
| Logo on the site / in the admin | `src/components/Logo/Logo.tsx` (header, footer) · `src/components/admin/Brand.tsx` (login page, menu icon; set in `payload.config.ts` → `admin.components.graphics`) |

**Search filters:** free text (title, address, reference, place), sale/rent, area (all of Trogir / all of Okrug), settlement, type, price, price per m², area m², bedrooms, distance to sea, features (must have all selected), building status, listed within.
**Sorts:** newest, oldest, price ↑↓, €/m² ↑↓, largest.

**Property fields:** title, type, building status, price, area, price/m² (auto), bedrooms, bathrooms, floor / floors in building, plot, year built, energy class, features, summary, description · location, address, lat/lng, distance to sea · gallery, floor plans, street view (image, is-render, caption), 360° tour link · availability, sale/rent, reference, featured, published date, slug. Drafts + version history are on.

**Locations seeded:** Trogir, Čiovo (Balan), Mastrinka, Žedno, Arbanija, Slatine (Town of Trogir); Okrug Gornji, Okrug Donji (Okrug municipality).

---

## 5. Next up (in order)

1. **Agency details**: ~~brand name, logo~~ (done 2026-12-20), email, phone → `src/config/site.ts`. Replace the “Contact details coming soon” box with a real viewing-request form (the template’s form builder can save requests and email the agency).
2. **Native-speaker check** of the Croatian and German site text (`src/i18n/messages/hr.ts`, `de.ts`) and of the sample listing translations.
3. **Admin polish**: roles (admin vs agent), admin in Croatian (Payload supports it; our field labels need HR versions), column layout, bulk “mark as sold”.
   - **Distance to sea, automatically** (idea): work it out from the pin and the coastline we already have in the map data, so agents don’t measure it.
   - Short Google share links (`maps.app.goo.gl/…`) can’t be read yet; agents must open them first or copy the coordinates. A small server helper could follow the link.
4. **Map extras**: “search this area” (filter by the visible part of the map), highlight the pin when hovering a card, cluster badges with counts when zoomed out.
5. **Listing page polish**: floor plans, share button, similar listings (photo viewer is in “Right now”). On phones, a sticky bottom bar with price + “Contact / request a viewing” once the agency's contact details exist.
6. **Home page**: hero + search + featured listings (currently `/` redirects to `/properties`).
7. **Translation helper in the admin** (idea): a button that drafts the EN/DE text from the Croatian one for the agent to check.

## 6. Hosting & deployment

**Setup:** Vercel (website + admin, Frankfurt region) · Neon (Postgres database, EU Frankfurt) · Cloudflare R2 (photos, served from its own domain, e.g. `media.<domain>`).
**Cost plan:** €0 until launch (develop locally; optional private test site on Netlify’s free plan). At launch: Vercel Pro ~$20/month; Neon and R2 free tiers should cover a small agency at first. Check current prices before signing up.

**How it works in code** (done):
- `DATABASE_URL` starting with `postgres://` → Postgres; otherwise SQLite. See `src/payload.config.ts`.
- `S3_BUCKET` set → photos go to R2, uploaded straight from the browser (avoids Vercel’s 4.5 MB request limit) and served from `S3_PUBLIC_URL`. See `src/plugins/index.ts`.
- `vercel.json`: build command `npm run ci` = apply database migrations, then build. Region `fra1`.
- Migrations live in `src/migrations/`. Tested on a temporary Postgres: migrations apply, seed works, all searches match SQLite.
- All settings are listed in `.env.example`.

**Simplest setup — everything inside Vercel** (code supports it since 2026-12-20):
- Database: **Neon** added from Vercel’s *Storage* tab → sets `DATABASE_URL` automatically.
- Photos: **Vercel Blob** added from the *Storage* tab → sets `BLOB_READ_WRITE_TOKEN`; the code uses Blob when that is set and no `S3_BUCKET` is (R2 stays the alternative for later).

**Steps only you can do** (your accounts; I can’t sign in for you):
1. ~~Merge the pull request~~ — done (PR #1 merged into `main`; Vercel deploys `main` as production).
2. Go to **vercel.com** → sign up / log in **with GitHub** → *Add New… → Project* → import `vstrah00/lasic-agency`. Framework: Next.js (detected). Build command comes from `vercel.json` (`npm run ci` = database migrations + build).
3. Before the first deploy, under *Environment Variables* add three long random values (generate each with `openssl rand -hex 32` in a terminal): `PAYLOAD_SECRET`, `CRON_SECRET`, `PREVIEW_SECRET`. Do **not** add `NEXT_PUBLIC_SERVER_URL` (the code then uses Vercel’s own URL). Optional: `SITE_NOINDEX=1` keeps search engines away until launch.
4. Deploy. The first build fails without a database — that’s expected.
5. Project → **Storage** → *Create* → **Neon (Postgres)**, region **Frankfurt (eu-central-1)** → connect to the project. Then *Create* → **Blob** → connect. Check *Settings → Environment Variables* shows `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` (if Neon only added `POSTGRES_URL`, add `DATABASE_URL` with the same value).
6. *Deployments* → **Redeploy**. Open `https://<project>.vercel.app/admin` → create the first admin user.
7. Optional sample data online: in a terminal in this folder run `DATABASE_URL='<from Vercel>' BLOB_READ_WRITE_TOKEN='<from Vercel>' npm run seed:properties` (paste the values yourself; don’t share them in chat). Delete the `DEMO-` listings before the real launch.
8. Plan note: Vercel Hobby (free) is for non-commercial use; switch to **Pro** once the site works for the agency.

**Alternative (later): Cloudflare R2 for photos** — create a bucket + public custom domain + API token, set `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION=auto`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL`, and a CORS rule allowing `PUT`/`GET` from the site. R2 wins over Blob when both are set.

**Custom domain:** Vercel → *Settings → Domains* → add the agency’s domain and follow the DNS instructions.

**Ongoing maintenance:** monthly dependency updates (Payload + Next.js), check that Neon backups/point-in-time restore work, uptime + error alerts, renew domain. Agency staff manage listings in the admin; no developer needed day to day.

---

## 7. Roadmap

**Phase 2 — Map & better search**
- ✅ Custom map. Next: map extras (§5), saved listings (heart) and saved searches with email alerts, counts next to each filter option.

**Phase 3 — Street view (“drop in”)**
- One outside view per building: photo for finished buildings, render for unfinished ones. Fields already exist; listing page already shows it, with a “Visualisation” label for renders.
- Store the viewpoint (lat/lng + direction) so a camera icon on the map opens the view.
- Optional later: a single-point 360° panorama (look around, no moving) with Photo Sphere Viewer.

**Phase 4 — Languages & SEO**
- ✅ Croatian, English, German (site, URLs with hreflang alternates, listing content).
- Next: sitemap of all listings in all three languages, structured data (schema.org `RealEstateListing`), Open Graph images, translated CMS pages (About, Contact).

**Phase 5 — Immersion**
- 360° tours (Photo Sphere Viewer / Pannellum) and real 3D (Gaussian splatting with Spark, or react-three-fiber).

**Launch checklist** (besides §6)
- Email sending for viewing requests and password resets (e.g. Resend), cookie-free analytics, legal pages, delete `DEMO-` listings, real photos, Google Search Console.

---

## 8. Open questions (for the agency)

- ~~Final brand name and logo?~~ **Lasić Agency** + sunset logo (received 2026-12-20). Is there a **vector (SVG/PDF) version** of the logo from the designer? The PNG has small export flaws (see §9).
- Colours: keep the site’s **blue** accent next to the pink/orange logo, or match the site to the logo?
- **Email and phone** for viewing requests? WhatsApp too?
- **Languages**: Croatian + English at launch? German?
- **Rentals** too, or sales only? (Model supports both; search defaults to sale.)
- More places beyond Trogir and Okrug (Seget, Marina, Drvenik islands)? They can be added in the admin under Locations.
- How many **agents** will use the admin, and should agents only edit their own listings?
- Any legally required details to show on listings or in the footer (agency registration, energy certificate class)?
- Where will real **photos and renders** come from, and roughly how many listings at launch?
- Who writes the **English and German** listing text: the agents, a translator, or a draft-translation helper in the admin?
- Should the map cover more to the west/east (e.g. Seget, Marina, Kaštela fully)? North/south were extended on 2026-12-20. The box is `MAP_BOUNDS` in `src/lib/map/area.ts` plus `npm run build:map` (downloads again by itself when the box changes).

---

## 9. Known issues / tech debt

- `npm run lint` crashes inside the template’s ESLint setup (“Converting circular structure to JSON”). Not caused by our code; `npx tsc --noEmit` passes. Fix when upgrading ESLint config.
- Node is 26.11; Payload asks for ≥ 26.13.1. Works, with a warning. Upgrade Node when convenient.
- Sample photos are stock/area photos, not the actual (fictional) properties; two Commons views are stand-ins (Okrug Gornji marina used for the Trogir-marina listing; the “Slatine” view is labelled Slatine on Commons but hard to confirm). The studio’s building photo (DEMO-103) looks older than the others — swap if wanted (edit `seed-data/photos.ts`, delete its file in `.cache/seed-photos/`, re-seed).
- Template leftovers not used yet: Posts, Categories, the template’s `/search` page and its “Seed” button in the admin dashboard. Remove or repurpose (e.g. Posts → area guides / blog).
- Sample listings have no photos; cards show drawn placeholders. Delete `DEMO-` listings before launch.
- Logo PNG export flaws: a 1 px line along the bottom and right edges (cropped off by `build:brand`) and faint grey specks next to some stripes (invisible at website sizes, slightly visible on the 1200 × 630 share picture). A clean or vector master from the designer would fix both.
- Next.js writes `AGENTS.md` on every `next dev`. Keep it committed so the working tree stays clean.
- Map: place names can sit close to price pins when zoomed out; the map stays light in dark mode (on purpose, for now).
- Template pages (Posts, `/search`, CMS pages) work under `/hr|en|de/…` but their content isn’t translated, and links built by the template’s `CMSLink` have no language prefix (they reach the right language through a redirect).
- The 404 page shows all three languages (Next.js doesn’t tell it which one the visitor used).
- Payload gotcha (fixed, keep in mind): in a hook, a nested Local API call that receives `req` overwrites `req.locale`. Restore it afterwards, as `buildSearchText` does.
- The directions links follow Google’s and Apple’s documented formats (Apple’s needs iOS 18.4+ / macOS 15.4+). Not yet tried on real phones: check on an iPhone and an Android before launch.
- With the exact location hidden, several listings in one settlement share the same pin spot (the map shows them as dots).
- Search text is built when a listing is saved. If a location is renamed, existing listings keep the old name in search until they are saved again (could add a hook on Locations later).
- Local SQLite and hosted Postgres can differ in small ways. Before launch, test the private test site on Postgres, not just locally.

---

## 10. Work log

### 2026-12-20
- Researched UI kits and starters on GitHub; built a design canvas with 4 directions. Picked A + B’s sorting.
- Scaffolded Payload website template (SQLite), branch `feat/property-search`.
- Added Properties and Locations collections, price-per-m² hook, Croatian-aware slugs (`Žedno` → `zedno`).
- Seeded 8 real settlements (coordinates from OpenStreetMap) and 12 sample listings.
- Built `/properties` (filters in URL, B-style sort row, A-style type chips, active-filter chips, pagination, mobile filter toggle) and `/properties/[slug]` (facts, features, description, street view section, price box).
- Header/footer rebranded, Inter font with Croatian characters, blue accent, light + dark mode.
- Verified in the browser: sorting, area/settlement/feature/price filters, typing without losing focus, chips, listing page, phone width, light/dark. Found and fixed: multi-feature filter returned nothing on SQL (now uses `all`); cards not filling their grid cell.
- Hosting decided: Vercel + Neon + Cloudflare R2, no paid plans until launch. Added Postgres adapter (picked by `DATABASE_URL`), R2 photo storage (on when `S3_BUCKET` is set, browser-direct uploads), `vercel.json`, `npm run ci`, `npm run migrate:create`, first two migrations, updated `.env.example`.
- Tested the Postgres path on a temporary in-memory Postgres: migrations, seed and all searches match SQLite. Found that searching without Croatian letters (“ciovo”) found nothing; added a hidden accent-free search field, now identical on both databases and verified in the browser.
- **Custom map:** builder script downloads OpenStreetMap data for Trogir/Čiovo/Okrug (via the French Overpass server; the main one was overloaded) and writes a 1 MB SVG: land from coastlines, 8,977 buildings, roads, paths, beaches, land use, piers, airport. Fixed a bug where closed shapes collapsed to one point. Map component with drag, pinch, Ctrl/⌘+scroll, double-click, buttons and arrow-key zoom/pan; price pins (overlapping ones become dots), a card on click, place names and the OSM credit. Added a List/Map toggle on search and a location map on listing pages. Fixed the controls drifting when zoomed (map box now `overflow: clip`) and edge pins being cut off (whole area fits by default).
- **Languages:** pages moved under `/[locale]/`; `proxy.ts` redirects language-less URLs using the saved cookie or browser language; HR/EN/DE dictionaries with correct Croatian plurals and cases; prices, areas and dates formatted per language; language switcher keeps the page and filters; hreflang alternates. Payload localization on listing text (fallback to Croatian), search text covers all three languages. Sample listings seeded in all three. Fixed English/German text not saving (nested lookup in a hook changed the save language). Local database rebuilt and Postgres migration regenerated (nothing was online yet).
- Verified in the browser: German map view with pins and card, zoom and pan, Croatian grammar and formatting, switching to English keeps filters, English listing page with map, redirects for de-AT/en-GB/sr/no preference, old links, 404s.
- **Flags + selector:** dropdown with flag images (flag-icons, MIT) and native language names; closes on Escape / outside click; keeps page and filters.
- **Directions:** Google Maps / Apple Maps buttons in the map card and in the listing page’s Location section, built from the pin.
- **Exact or approximate location** setting per listing (+ migration `exact_location`); sample DEMO-107 (Arbanija) set to approximate.
- **Admin location picker:** click the map, paste coordinates / Google or Apple Maps links (also degrees-minutes-seconds), “use the centre of <settlement>”, check in Google Maps, clear. Pan/zoom code moved into a shared hook used by the website maps too. Fixed an infinite re-render the picker triggered in that hook.
- Verified: flags menu on desktop and phone width, map card links (exact coordinates), approximate listing (settlement pin, note, hidden address, links to settlement), admin picker click and paste (with a temporary local test admin, deleted afterwards; nothing saved).
- **Sample photos:** reviewed mint.gg pack (rejected: generic 3D cutouts) and domus-nekretnine.hr (style reference only). Picked 30 Unsplash + 12 Wikimedia Commons photos (owner approved the list on a preview page). Seed downloads them once (JPEG check, gentle rate for Wikimedia), adds them to the media library with credits, attaches galleries + street views (photo for finished buildings, render with “visualisation” label for the Mastrinka new build). Media got Credit/Credit link fields (+ migration `media_credit`); listing page shows credits. DEMO-102 and DEMO-111 changed from stone houses to modern new builds; descriptions now include a details paragraph (standard of build, parking, garden, pool, distance to sea) in HR/EN/DE.
- Verified: all 12 cards show photos, gallery + credits with links on the listing page, render street view with label in German.
- **Docs for new chats:** added `CLAUDE.md` (project guide read automatically by Claude) and a “Right now” handoff section in this file.
- **GitHub:** repo-local git author set to the owner’s GitHub identity (no-reply email). Created private repo `vstrah00/lasic-agency`, pushed `main` and `feat/property-search` (first big commit).
- **Merged** PR #1 into `main` (merge commit); local copy switched to `main`. Lesson: stop the dev server before switching branches — a running server re-reads the config of whatever branch is checked out and may try to change the local database (it didn’t: data checked intact, incl. the owner’s admin user).
- **Vercel prep:** added `@payloadcms/storage-vercel-blob` (used when `BLOB_READ_WRITE_TOKEN` is set and no S3), regenerated the admin import map with both upload handlers, `SITE_NOINDEX` switch, §6 rewritten as click-by-click Vercel steps. First production build passes.
- **Swipeable photos:** card photo strips and a listing gallery with a full-screen viewer (HR/EN/DE labels). Verified: card next/prev + dots (no accidental navigation), viewer opens at the clicked photo, arrow keys, credit caption, Esc closes and unlocks the page, phone swipe with counter.

### 2026-12-20 (session 2)
- **Logo + brand name.** Owner added `LA-logo.png` (1920 px, transparent). Moved to `brand/LA-logo.png`; new `npm run build:brand` (sharp) crops it to its edges (ignoring a 1 px export line) and writes `public/brand/logo.png` (622 × 480), `logo-small.png`, `icon-192.png`, `apple-touch-icon.png` (white background), `og-default.png` (1200 × 630) and a 16/32/48 px `public/favicon.ico`.
- Site name `Lasić Agency`. Header: logo (44 px) + name; footer: logo (64 px) + name + tagline. Tab icons and share picture set in the page metadata; the default share description is now the tagline in the page's language (was the template's “open-source website” text). Removed the template's Payload `favicon.svg` and `website-template-OG.webp`.
- Admin: agency logo on the login page and as the menu icon (`admin.components.graphics`), tab title “… — Lasić Agency”, agency tab icon. Import map regenerated.
- Verified in the browser: header/footer in dark and light mode, phone width, HR/EN/DE titles, icons and share tags in the page head, admin login page; no console errors. Type check passes. Production build not run (a dev server was running on the same `.next` folder).
- Owner wasn't happy with the logo on a white header in light mode. Header and footer now always use the dark colours (`data-theme="dark"`); the rest of the page still follows light/dark. Verified light + dark, phone width, language menu and the footer's theme menu (it opens in light colours, which reads fine); no console errors; type check passes.
- Search page: type chips and sort row are now always stacked (types on top), also on wide screens where they used to sit side by side and wrap. Verified at 1600 px in map view.
- **Tab icon:** owner added `icon-navbar.jpg` (sunset on purple, 4001 × 4001, 571 KB). Cut off its 2 px light export frame and saved a 512 px copy as `brand/tab-icon.jpg` (17 KB); the original went to the macOS Trash. `build:brand` now makes `favicon.ico` (16/32/48), `icon-192.png` and `apple-touch-icon.png` (full square, iOS rounds it) from it; falls back to the logo if the file is missing. Checked in the browser at 16/32/192 px on light and dark; head links unchanged. Type check: my files pass, but the search page currently fails (`FiltersPanel` now needs `total`, and the page errors with “useFiltersUI must be used inside <FiltersUIProvider>”) — that's from filter-panel edits in progress elsewhere, not this change.
- **Mobile polish** (owner: on phones the stacked type/sort rows and the map/filter placement weren't good). Header on phones: logo + name + language on one row, links on a slim row below (141 → ~100 px). Search page below 1024 px: sticky toolbar with Filters (count badge), a sort dropdown (phone's own picker) and a Map/List button; filters open as a full-screen panel (focus on close button, page locked, Esc, Tab stays inside, closes itself at desktop width) with a live “Prikaži 4 nekretnine” button; type chips scroll sideways in one row; map runs edge to edge at 5:4 so the whole area shows without empty sea; heading smaller. First result now starts ~340 px from the top instead of ~700. Map (all sizes): opens framed on the results and re-frames when filters change; place names hidden where a pin would cover them. Listing page on phones: price under the title.
- Verified at 375 px (list + map, filter panel open → tick Okrug → “Prikaži 4 nekretnine” → closes, focus back on the button, map zooms to Okrug; sticky toolbar while scrolling), 768 px (German) and 1280 px (desktop unchanged: sidebar, pill sort row, toggle). Type check passes; no new console errors.
- **Tab icon → PNG.** Owner supplied `brand/tab-icon.png` (480 px, transparent sun, no lettering) as the better version. `build:brand` now crops it to its edges for `favicon.ico` (16/32/48) and `icon-192.png` (transparent), and puts it on white for `apple-touch-icon.png`. Checked enlarged on light and dark tab bars; the site serves the new files. `brand/tab-icon.jpg` is no longer used (left in place for the owner to delete). Browsers keep old tab icons cached — a hard refresh may be needed to see it.
- **Pull-up list sheet on phones** (owner chose it over “cards on the map” and “just smoother”). In map view below 1024 px the map sticks under the toolbar and the results are a rounded sheet that slides over it while scrolling; the handle (“12 nekretnina ⌃”) jumps between the two positions (smooth, or instant with reduced motion) and its spoken label says which way it moves. The map's credit and pin card move up by the sheet's 20 px overlap. Verified at 375 px (sheet below map → scroll covers map with map fixed at 56 px; handle up → sheet at the toolbar, handle down → whole map visible), 768 px (English) and 1280 px (desktop unchanged: no handle, map not sticky, 16 px gap). List view unchanged. Type check passes; no new console errors.
- **Taller phone map + bigger map area** (owner: on load the phone map should fill more of the screen, more vertical; download more map if needed). Map file extended from 43.472–43.537 N to 43.432–43.592 N (same west/east): adds Split airport, Kaštela and the hills to the north and open sea to the south; 14,113 buildings, 1.74 → 1.87 MB (685 KB gzipped; decode ~160 ms vs ~90 ms before on the Mac). Build script: downloads cached per box (changing the box re-downloads by itself), buildings in four quarters; old caches removed. Zoom is now measured against the core area (`CORE_BOUNDS`), so desktop search, listing pages (zoom within 0.5 %) and the admin picker look as before. Phone map view: heading visible only to screen readers, toolbar directly under the header, map `100svh − 20rem` (492 px on a 812 px phone, was 300 px) filled with real map, list peeking ~120 px. Verified at 375 px (load, sheet up/down), 1280 px (desktop framing unchanged) and the listing page map. Type check passes.
- **Photo in the map card.** Tapping a pin now shows a small (72 px) square photo of the listing next to its title and price; tapping the photo opens the listing like the “View property” button (hidden from keyboard/screen readers so the link isn't announced twice). The map query loads only each gallery picture's URL, file name, alt and the 500 × 500 square copy (`populate`), and Next.js shrinks it to the size shown; listings without photos show no thumbnail. Lesson: Payload builds upload URLs from `filename`, so a `select`/`populate` asking for `url` must ask for `filename` too. Verified on phone and desktop width; type check passes.
- **Map card polish** (owner: better popup animation on phone and desktop, no blue strip, popup hid most of the map). Card is now one tappable row (64 px photo, place · size, title in max 2 lines, price + €/m², chevron) plus compact Google/Apple Maps buttons (their heading kept for screen readers); “View property” button removed (the row is the link, named “View property: <title>”). Enter: rises 16 px, 95 % → 100 %, fades in (CSS `@starting-style` via Tailwind `starting:`); exit: sinks and fades over 150 ms before unmounting; chosen price pin grows to 110 %. After opening, the map pans smoothly (320 ms, ease-out, stops when touched) so the pin sits above the card and inside the edges. Zoom-out limit now also keeps the map covering the box height (fixes the sea-coloured strip on 430 × 932 phones). Verified at 430 × 932 dark (no strip; card 150 px; animation start/end values; pin under the card moved to 12 px above it; pin cut off at the right edge moved in) and 1280 × 800 light (bottom-left pin moved clear of the card). The preview pane runs animation frames at ~3 fps, so judge smoothness on a real phone. Type check passes.
- **Logo without the repeated name.** Header: logo only, 52 px on desktop / 48 px on phones, as the home link (named by its alt text); footer: logo (home link) + tagline. Phone header height unchanged (97 px), so the map view's layout is unchanged. Verified desktop + phone; type check passes.
- Tried a bigger header logo (76 px desktop / 56 px phone, more padding); owner preferred the previous size, so it's back to 52 px desktop / 48 px phone.
- Header logo got a little more room (same size; ~4 px more above and below: desktop header 69 → 77 px, phone 97 → 105 px). Phone map height reduced by the same 8 px so the list still peeks ~120 px.
- **Shipped to GitHub:** one commit (4d412e5) on `feat/brand-logo`, pushed; PR #2 opened. Checks before: type check, no schema changes (`migrate:create` reported none), full `npm run build` + sitemap passed in a temporary copy of the commit (node_modules cloned with `cp -c`, removed afterwards). Vercel: not connected to the repo yet (no deployments on GitHub), and no Vercel CLI on the Mac — owner's account steps in §6 are still needed.
- **Merged PR #2** into `main` (merge commit d74c116); local copy switched to `main` (same files, so the running dev server was unaffected).
- **First deploy (owner, 2026-12-20):** live at https://lasic-agency-delta.vercel.app (Neon + Vercel Blob, Frankfurt DB). Online DB was empty → owner ran `seed:properties` with the hosted values. Problems found and fixed: (1) Blob store had been created **private** → uploads refused; owner made a **public** store. (2) The seed run from the Mac put the Postgres DB in dev "push" mode → next deploy's `payload migrate` stopped at a data-loss prompt; owner deleted the `batch = -1` row in `payload_migrations`, and the Postgres adapter now has `push: false`. (3) Photos didn't show: Blob URLs carry `?prefix=media` and `getMediaUrl` added a second `?` → Vercel's image optimizer refused (`INVALID_IMAGE_OPTIMIZE_REQUEST`); now joins with `&`. Owner rotated the Neon password and Blob token after they appeared in the terminal.
