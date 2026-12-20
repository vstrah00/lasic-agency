# Lasic Agency — project plan & work log

Real-estate website for an agency focused on **Trogir and Okrug** (Čiovo), Croatia.
This file is the source of truth for what's done, what's next, and what's decided. Update it at the end of every work session.

_Last updated: 2026-12-20_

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
| Real photos, contact details, brand | ❌ Waiting on agency (see §8 Open questions) |

| Swipeable photos (cards + listing gallery + full-screen viewer) | ✅ Done, verified on desktop and phone width |
| GitHub repository | ✅ Private: https://github.com/vstrah00/lasic-agency (`main` + `feat/property-search`) |

Branch: everything is merged into **`main`** (PR #1, 2026-12-20). Start new work on a new branch from `main`.

### Right now (handoff — read this first in a new chat)

_Updated 2026-12-20, end of session 1._

The previous chat ran long; this is exactly where work stopped:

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
```

- Admin: http://localhost:3000/admin. The first visit asks you to create the first admin user. Switch the content language (Hrvatski / English / Deutsch) at the top of a listing.
- Local database: `lasic-agency.db` (SQLite, git-ignored). Delete it to start fresh, then re-seed.
- Uploaded photos live in `public/media/` locally (git-ignored). Sample photos are downloaded once into `.cache/seed-photos/` (git-ignored) and re-used by later seeds.
- After changing any collection: `npm run generate:types`, then `npm run migrate:create -- <short-name>` (creates the Postgres migration for hosting; commit it).
- After adding admin components: `S3_BUCKET=x npx payload generate:importmap` (the `S3_BUCKET` makes sure the hosted photo-upload component is included).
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
| 2026-12-20 | **Map = one static SVG built from OpenStreetMap** (coastline, 9k buildings, roads, beaches, land use; 1 MB) with our own pan/zoom component | No tile server, API key or per-view cost; works offline; same look everywhere. Rebuild when the area changes (`npm run build:map`) |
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
| Sort row, type chips, active-filter chips, pager | `src/components/properties/ResultsControls.tsx` |
| Card + placeholder art | `src/components/properties/PropertyCard.tsx`, `PropertyPlaceholder.tsx` |
| Agency name / contacts / areas | `src/config/site.ts` |
| Sample data | `src/scripts/seed-properties.ts`, photo list + downloader `src/scripts/seed-data/photos.ts` |
| Database choice (SQLite / Postgres) | `src/payload.config.ts` |
| Photo storage (local / Cloudflare R2) | `src/plugins/index.ts` |
| Postgres migrations | `src/migrations/` |
| Hosting settings, environment variables | `vercel.json`, `.env.example` |
| Map area box + lat/lng → map position | `src/lib/map/area.ts` |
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

**Search filters:** free text (title, address, reference, place), sale/rent, area (all of Trogir / all of Okrug), settlement, type, price, price per m², area m², bedrooms, distance to sea, features (must have all selected), building status, listed within.
**Sorts:** newest, oldest, price ↑↓, €/m² ↑↓, largest.

**Property fields:** title, type, building status, price, area, price/m² (auto), bedrooms, bathrooms, floor / floors in building, plot, year built, energy class, features, summary, description · location, address, lat/lng, distance to sea · gallery, floor plans, street view (image, is-render, caption), 360° tour link · availability, sale/rent, reference, featured, published date, slug. Drafts + version history are on.

**Locations seeded:** Trogir, Čiovo (Balan), Mastrinka, Žedno, Arbanija, Slatine (Town of Trogir); Okrug Gornji, Okrug Donji (Okrug municipality).

---

## 5. Next up (in order)

1. **Agency details**: brand name, logo, email, phone → `src/config/site.ts`. Replace the “Contact details coming soon” box with a real viewing-request form (the template’s form builder can save requests and email the agency).
2. **Native-speaker check** of the Croatian and German site text (`src/i18n/messages/hr.ts`, `de.ts`) and of the sample listing translations.
3. **Admin polish**: roles (admin vs agent), admin in Croatian (Payload supports it; our field labels need HR versions), column layout, bulk “mark as sold”.
   - **Distance to sea, automatically** (idea): work it out from the pin and the coastline we already have in the map data, so agents don’t measure it.
   - Short Google share links (`maps.app.goo.gl/…`) can’t be read yet; agents must open them first or copy the coordinates. A small server helper could follow the link.
4. **Map extras**: “search this area” (filter by the visible part of the map), highlight the pin when hovering a card, cluster badges with counts when zoomed out.
5. **Listing page polish**: floor plans, share button, similar listings (photo viewer is in “Right now”).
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

- Final **brand name** and **logo**? (`Lasic Agency` is a placeholder taken from the folder name.)
- **Email and phone** for viewing requests? WhatsApp too?
- **Languages**: Croatian + English at launch? German?
- **Rentals** too, or sales only? (Model supports both; search defaults to sale.)
- More places beyond Trogir and Okrug (Seget, Marina, Drvenik islands)? They can be added in the admin under Locations.
- How many **agents** will use the admin, and should agents only edit their own listings?
- Any legally required details to show on listings or in the footer (agency registration, energy certificate class)?
- Where will real **photos and renders** come from, and roughly how many listings at launch?
- Who writes the **English and German** listing text: the agents, a translator, or a draft-translation helper in the admin?
- Should the map cover more than Trogir, Čiovo and Okrug (e.g. Seget, Marina)? The box is one setting in `src/lib/map/area.ts` plus `npm run build:map`.

---

## 9. Known issues / tech debt

- `npm run lint` crashes inside the template’s ESLint setup (“Converting circular structure to JSON”). Not caused by our code; `npx tsc --noEmit` passes. Fix when upgrading ESLint config.
- Node is 26.11; Payload asks for ≥ 26.13.1. Works, with a warning. Upgrade Node when convenient.
- Sample photos are stock/area photos, not the actual (fictional) properties; two Commons views are stand-ins (Okrug Gornji marina used for the Trogir-marina listing; the “Slatine” view is labelled Slatine on Commons but hard to confirm). The studio’s building photo (DEMO-103) looks older than the others — swap if wanted (edit `seed-data/photos.ts`, delete its file in `.cache/seed-photos/`, re-seed).
- Template leftovers not used yet: Posts, Categories, the template’s `/search` page and its “Seed” button in the admin dashboard. Remove or repurpose (e.g. Posts → area guides / blog).
- Sample listings have no photos; cards show drawn placeholders. Delete `DEMO-` listings before launch.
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
