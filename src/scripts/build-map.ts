/**
 * Builds our own map of Trogir, Čiovo and Okrug from OpenStreetMap data:
 * coastline, land use, beaches, buildings, roads and paths → public/map/trogir-okrug.svg
 *
 *   npm run build:map              (re-uses the last download in .cache/ if there is one)
 *   npm run build:map -- --fresh   (downloads current OpenStreetMap data again)
 *
 * Nothing is fetched when people use the site: the SVG is a static file we commit.
 * Map data © OpenStreetMap contributors (ODbL) — the credit must stay visible on the map.
 */
import fs from 'node:fs'
import path from 'node:path'

import { MAP_BOUNDS, MAP_HEIGHT, MAP_WIDTH, project } from '../lib/map/area'

type Pt = [number, number]
type Geo = { lat: number; lon: number }
type OsmWay = { type: 'way'; id: number; tags?: Record<string, string>; geometry?: Geo[] }
type OsmRelation = {
  type: 'relation'
  id: number
  tags?: Record<string, string>
  members?: { type: string; role: string; geometry?: Geo[] }[]
}

const ROOT = process.cwd()
const CACHE_DIR = path.join(ROOT, '.cache')
const OUT_FILE = path.join(ROOT, 'public', 'map', 'trogir-okrug.svg')
const W = MAP_WIDTH
const H = MAP_HEIGHT
const { south: S, west: Wl, north: N, east: E } = MAP_BOUNDS

const HEAD = `[out:json][timeout:180][bbox:${S},${Wl},${N},${E}];`
const MID_LON = ((Wl + E) / 2).toFixed(4)
const MID_LAT = ((S + N) / 2).toFixed(4)
/** Cached downloads are tied to the box: changing MAP_BOUNDS downloads again by itself. */
const BOX_KEY = [S, Wl, N, E].join('_')
const buildings = (s: string | number, w: string | number, n: string | number, e: string | number) =>
  `[out:json][timeout:180][bbox:${s},${w},${n},${e}];way[building];out geom;`

/** Downloaded in parts: the public servers are often busy and refuse big queries. */
const PARTS: Record<string, string> = {
  coast: `${HEAD}way[natural=coastline];out geom;`,
  land: `${HEAD}(
    way[landuse];
    way[natural~"^(wood|scrub|heath|grassland|beach|sand|bare_rock|wetland)$"];
    way[leisure~"^(park|pitch|garden|playground|marina)$"];
    way[aeroway~"^(runway|taxiway|apron)$"];
    way[amenity=parking];
    way[man_made~"^(pier|breakwater|groyne)$"];
    relation[type=multipolygon][~"^(landuse|natural|leisure|building)$"~"."];
  );out geom;`,
  roads: `${HEAD}way[highway];out geom;`,
  // Buildings are the biggest part: four quarters keep each request small enough for the public servers.
  'buildings-nw': buildings(MID_LAT, Wl, N, MID_LON),
  'buildings-ne': buildings(MID_LAT, MID_LON, N, E),
  'buildings-sw': buildings(S, Wl, MID_LAT, MID_LON),
  'buildings-se': buildings(S, MID_LON, MID_LAT, E),
}

const ENDPOINTS = [
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function downloadPart(name: string, query: string): Promise<(OsmWay | OsmRelation)[]> {
  let wait = 5_000
  for (let attempt = 1; attempt <= 10; attempt++) {
    for (const url of ENDPOINTS) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'real-estate-area-map-builder/1.0' },
          body: new URLSearchParams({ data: query }),
        })
        const text = await res.text()
        if (!res.ok || !text.trimStart().startsWith('{')) throw new Error(`HTTP ${res.status}`)
        const json = JSON.parse(text) as { elements: (OsmWay | OsmRelation)[] }
        console.log(`  ${name}: ${json.elements.length} features from ${new URL(url).host}`)
        return json.elements
      } catch (e) {
        console.warn(`  ${name}: ${new URL(url).host} busy (${(e as Error).message}), attempt ${attempt}`)
      }
    }
    await sleep(wait)
    wait = Math.min(wait * 2, 60_000)
  }
  throw new Error(`Could not download "${name}" — the OpenStreetMap servers are busy, try again later`)
}

async function download(fresh: boolean): Promise<{ elements: (OsmWay | OsmRelation)[] }> {
  const elements: (OsmWay | OsmRelation)[] = []
  fs.mkdirSync(CACHE_DIR, { recursive: true })
  for (const [name, query] of Object.entries(PARTS)) {
    const file = path.join(CACHE_DIR, `osm-${name}-${BOX_KEY}.json`)
    if (!fresh && fs.existsSync(file)) {
      elements.push(...JSON.parse(fs.readFileSync(file, 'utf8')))
      console.log(`  ${name}: from cache`)
      continue
    }
    const part = await downloadPart(name, query)
    fs.writeFileSync(file, JSON.stringify(part))
    elements.push(...part)
  }
  return { elements }
}

// ── geometry helpers ─────────────────────────────────────────────

const key = (g: Geo) => `${g.lat.toFixed(7)},${g.lon.toFixed(7)}`
const toPts = (geo: Geo[]): Pt[] => geo.map((g) => {
  const { x, y } = project(g.lat, g.lon)
  return [x, y]
})
const isClosed = (geo: Geo[]) => geo.length > 3 && key(geo[0]) === key(geo[geo.length - 1])

/** Joins way pieces that share end points. `directed`: never reverse (coastlines have a direction). */
function stitch(pieces: Geo[][], directed: boolean): Geo[][] {
  const left = pieces.filter((p) => p.length > 1).map((p) => [...p])
  const out: Geo[][] = []
  while (left.length) {
    let chain = left.pop() as Geo[]
    let grew = true
    while (grew && !isClosed(chain)) {
      grew = false
      for (let i = 0; i < left.length; i++) {
        const p = left[i]
        const cs = key(chain[0])
        const ce = key(chain[chain.length - 1])
        const ps = key(p[0])
        const pe = key(p[p.length - 1])
        if (ce === ps) chain = [...chain, ...p.slice(1)]
        else if (pe === cs) chain = [...p, ...chain.slice(1)]
        else if (!directed && ce === pe) chain = [...chain, ...[...p].reverse().slice(1)]
        else if (!directed && cs === ps) chain = [...[...p].reverse(), ...chain.slice(1)]
        else continue
        left.splice(i, 1)
        grew = true
        break
      }
    }
    out.push(chain)
  }
  return out
}

/** Ramer–Douglas–Peucker line simplification (tolerance in map units). */
function simplify(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 4 || tol <= 0) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack: [number, number][] = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop() as [number, number]
    const [ax, ay] = pts[a]
    const [bx, by] = pts[b]
    const dx = bx - ax
    const dy = by - ay
    const len = Math.hypot(dx, dy)
    let maxD = 0
    let idx = -1
    for (let i = a + 1; i < b; i++) {
      // Closed rings start and end on the same point: measure distance to that point instead.
      const d =
        len < 1e-9
          ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay)
          : Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len
      if (d > maxD) {
        maxD = d
        idx = i
      }
    }
    if (maxD > tol && idx > 0) {
      keep[idx] = 1
      stack.push([a, idx], [idx, b])
    }
  }
  return pts.filter((_, i) => keep[i])
}

const fmt = (n: number) => {
  const s = n.toFixed(1)
  return s.endsWith('.0') ? s.slice(0, -2) : s
}
const ringD = (pts: Pt[]) => `M${pts.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(' ')}Z`
const lineD = (pts: Pt[]) => `M${pts.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(' ')}`

const MARGIN = 60
const touchesView = (pts: Pt[]) => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of pts) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  return maxX > -MARGIN && minX < W + MARGIN && maxY > -MARGIN && minY < H + MARGIN
}

// ── coastline → land polygons ────────────────────────────────────
// OSM coastlines keep land on their LEFT. We cut each coastline chain to the map box
// and close the pieces by walking the box edge anticlockwise (land stays on the left).

const PERIM = 2 * W + 2 * H
const EPS = 1e-6

function perimeterPos([x, y]: Pt): number {
  if (Math.abs(y - H) < EPS) return x // bottom edge, eastwards
  if (Math.abs(x - W) < EPS) return W + (H - y) // east edge, northwards
  if (Math.abs(y) < EPS) return W + H + (W - x) // top edge, westwards
  return 2 * W + H + y // west edge, southwards
}

const CORNERS: { p: number; pt: Pt }[] = [
  { p: 0, pt: [0, H] },
  { p: W, pt: [W, H] },
  { p: W + H, pt: [W, 0] },
  { p: 2 * W + H, pt: [0, 0] },
]

function clipSegment(a: Pt, b: Pt): [number, number] | null {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const p = [-dx, dx, -dy, dy]
  const q = [a[0], W - a[0], a[1], H - a[1]]
  let t0 = 0
  let t1 = 1
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return null
    } else {
      const r = q[i] / p[i]
      if (p[i] < 0) {
        if (r > t1) return null
        if (r > t0) t0 = r
      } else {
        if (r < t0) return null
        if (r < t1) t1 = r
      }
    }
  }
  return t1 - t0 > 1e-12 ? [t0, t1] : null
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

type Piece = { pts: Pt[]; entry: number; exit: number; used?: boolean }

function coastToLand(chains: Geo[][]): { rings: Pt[][]; warnings: string[] } {
  const rings: Pt[][] = []
  const pieces: Piece[] = []
  const warnings: string[] = []

  for (const geo of chains) {
    const pts = toPts(geo)
    const closed = isClosed(geo)
    const parts: { pts: Pt[]; entry: number | null; exit: number | null }[] = []
    let cur: { pts: Pt[]; entry: number | null; exit: number | null } | null = null
    for (let i = 0; i < pts.length - 1; i++) {
      const clip = clipSegment(pts[i], pts[i + 1])
      if (!clip) continue
      const [t0, t1] = clip
      const c0 = lerp(pts[i], pts[i + 1], t0)
      const c1 = lerp(pts[i], pts[i + 1], t1)
      if (!cur) cur = { pts: [c0], entry: t0 > 0 ? perimeterPos(c0) : i === 0 ? null : perimeterPos(c0), exit: null }
      cur.pts.push(c1)
      if (t1 < 1) {
        cur.exit = perimeterPos(c1)
        parts.push(cur)
        cur = null
      }
    }
    if (cur) parts.push(cur)
    if (!parts.length) continue

    if (closed && parts.length === 1 && parts[0].entry === null && parts[0].exit === null) {
      rings.push(parts[0].pts) // island fully inside the map
      continue
    }
    // A closed chain whose start lies inside the box: its last and first parts are one piece.
    if (closed && parts.length > 1 && parts[0].entry === null && parts[parts.length - 1].exit === null) {
      const last = parts.pop()!
      parts[0] = { pts: [...last.pts, ...parts[0].pts.slice(1)], entry: last.entry, exit: parts[0].exit }
    }
    for (const part of parts) {
      if (part.entry === null || part.exit === null) {
        warnings.push(`coastline piece with a loose end inside the map (${part.pts.length} pts) — skipped`)
        continue
      }
      pieces.push({ pts: part.pts, entry: part.entry, exit: part.exit })
    }
  }

  for (const start of pieces) {
    if (start.used) continue
    const ring: Pt[] = []
    let cur = start
    for (let guard = 0; guard < pieces.length + 1; guard++) {
      cur.used = true
      ring.push(...cur.pts)
      let best: Piece | null = null
      let bestD = Infinity
      for (const p of pieces) {
        if (p.used && p !== start) continue
        const d = (p.entry - cur.exit + PERIM) % PERIM
        if (d < bestD) {
          bestD = d
          best = p
        }
      }
      if (!best) break
      const corners = CORNERS.map((c) => ({ ...c, d: (c.p - cur.exit + PERIM) % PERIM }))
        .filter((c) => c.d > EPS && c.d < bestD)
        .sort((a, b) => a.d - b.d)
      for (const c of corners) ring.push(c.pt)
      if (best === start) break
      cur = best
    }
    rings.push(ring)
  }
  return { rings, warnings }
}

// ── classify OSM features into map layers ────────────────────────

type Layer =
  | 'urban' | 'farm' | 'grass' | 'wood' | 'park' | 'pitch' | 'beach' | 'rock' | 'paved' | 'pier'
  | 'building' | 'path' | 'road-service' | 'road-minor' | 'road-major' | 'runway'

const AREA_LAYERS: Layer[] = ['urban', 'farm', 'grass', 'wood', 'park', 'pitch', 'beach', 'rock', 'paved', 'pier', 'building']

function classify(t: Record<string, string>, closed: boolean): Layer | null {
  if (t.building) return closed ? 'building' : null
  if (t.highway) {
    if (closed && t.area === 'yes') return 'paved'
    const h = t.highway.replace(/_link$/, '')
    if (['motorway', 'trunk', 'primary', 'secondary'].includes(h)) return 'road-major'
    if (['tertiary', 'unclassified', 'residential', 'living_street'].includes(h)) return 'road-minor'
    if (['service', 'pedestrian', 'track'].includes(h)) return 'road-service'
    if (['footway', 'path', 'steps', 'cycleway', 'bridleway'].includes(h)) return 'path'
    return null
  }
  if (t.aeroway === 'runway' || t.aeroway === 'taxiway') return closed ? 'paved' : 'runway'
  if (t.man_made && ['pier', 'breakwater', 'groyne'].includes(t.man_made)) return 'pier'
  if (!closed) return null
  if (t.aeroway === 'apron' || t.amenity === 'parking') return 'paved'
  const lu = t.landuse
  if (lu) {
    if (lu === 'forest') return 'wood'
    if (['residential', 'commercial', 'retail', 'industrial', 'construction', 'railway', 'port'].includes(lu)) return 'urban'
    if (['grass', 'meadow', 'cemetery', 'recreation_ground', 'village_green'].includes(lu)) return 'grass'
    if (['farmland', 'orchard', 'vineyard', 'farmyard', 'allotments', 'plant_nursery', 'greenhouse_horticulture'].includes(lu)) return 'farm'
    return null
  }
  const n = t.natural
  if (n) {
    if (['wood', 'scrub', 'heath'].includes(n)) return 'wood'
    if (['grassland', 'wetland'].includes(n)) return 'grass'
    if (['beach', 'sand'].includes(n)) return 'beach'
    if (n === 'bare_rock') return 'rock'
  }
  if (t.leisure) {
    if (['park', 'garden', 'playground'].includes(t.leisure)) return 'park'
    if (t.leisure === 'pitch') return 'pitch'
    if (t.leisure === 'marina') return 'paved'
  }
  return null
}

const TOLERANCE: Record<string, number> = { building: 0.25, default: 0.5, land: 0.6 }

// ── main ─────────────────────────────────────────────────────────

const fresh = process.argv.includes('--fresh')
console.log('OpenStreetMap data (cached parts are re-used; pass --fresh to download again):')
const data = await download(fresh)

const coast: Geo[][] = []
const areas: Record<string, string[]> = {}
const lines: Record<string, string[]> = {}
const multi: Record<string, string[]> = {}
const counts: Record<string, number> = {}

for (const el of data.elements) {
  const tags = el.tags ?? {}
  if (el.type === 'way') {
    const geo = el.geometry
    if (!geo || geo.length < 2) continue
    if (tags.natural === 'coastline') {
      coast.push(geo)
      continue
    }
    const closed = isClosed(geo)
    const layer = classify(tags, closed)
    if (!layer) continue
    const tol = TOLERANCE[layer] ?? TOLERANCE.default
    const pts = simplify(toPts(geo), tol)
    if (!touchesView(pts)) continue
    counts[layer] = (counts[layer] ?? 0) + 1
    if (AREA_LAYERS.includes(layer) && closed) (areas[layer] ??= []).push(ringD(pts.slice(0, -1)))
    else (lines[layer] ??= []).push(lineD(pts))
  } else if (el.type === 'relation') {
    const layer = classify(tags, true)
    if (!layer || !AREA_LAYERS.includes(layer)) continue
    const rings = (['outer', 'inner'] as const).flatMap((role) =>
      stitch(
        (el.members ?? []).filter((m) => m.type === 'way' && (m.role || 'outer') === role && m.geometry).map((m) => m.geometry!),
        false,
      ).filter(isClosed),
    )
    const pts = rings.map((r) => simplify(toPts(r), TOLERANCE[layer] ?? TOLERANCE.default))
    if (!pts.length || !pts.some(touchesView)) continue
    counts[layer] = (counts[layer] ?? 0) + 1
    ;(multi[layer] ??= []).push(pts.map((p) => ringD(p.slice(0, -1))).join(''))
  }
}

const { rings: landRings, warnings } = coastToLand(stitch(coast, true))
for (const w of warnings) console.warn(`  warning: ${w}`)
const landD = landRings.map((r) => ringD(simplify([...r, r[0]], TOLERANCE.land).slice(0, -1))).join('')

const FILL: Record<string, string> = {
  urban: '#ece8e1',
  farm: '#e8ebd6',
  grass: '#dde9cf',
  wood: '#d2e2c4',
  park: '#cfe5c2',
  pitch: '#c4dfb6',
  beach: '#f3e6c4',
  rock: '#e2ddd5',
  paved: '#e4e2de',
  pier: '#d9d6d0',
  building: '#d6d0c6',
}
const STROKE: Record<string, { color: string; width: number; casing?: string }> = {
  path: { color: '#ffffff', width: 0.9 },
  'road-service': { color: '#ffffff', width: 1.6, casing: '#ddd6ca' },
  'road-minor': { color: '#ffffff', width: 2.8, casing: '#d8d0c2' },
  'road-major': { color: '#fbe3a6', width: 4.2, casing: '#d9b96a' },
  runway: { color: '#d4d2cf', width: 10 },
}

const parts: string[] = []
parts.push(`<rect width="${W}" height="${H}" fill="#bfdcea"/>`)
parts.push(`<path d="${landD}" fill="#f5f3ee" stroke="#a9c9d9" stroke-width="1.2" stroke-linejoin="round"/>`)
for (const layer of AREA_LAYERS) {
  if (layer === 'building') continue
  if (areas[layer]?.length) parts.push(`<path d="${areas[layer].join('')}" fill="${FILL[layer]}"/>`)
  for (const d of multi[layer] ?? []) parts.push(`<path d="${d}" fill="${FILL[layer]}" fill-rule="evenodd"/>`)
}
if (lines.pier?.length) parts.push(`<path d="${lines.pier.join('')}" fill="none" stroke="${FILL.pier}" stroke-width="2.4" stroke-linecap="round"/>`)
if (areas.building?.length) parts.push(`<path d="${areas.building.join('')}" fill="${FILL.building}"/>`)
for (const d of multi.building ?? []) parts.push(`<path d="${d}" fill="${FILL.building}" fill-rule="evenodd"/>`)
const ROAD_ORDER = ['runway', 'path', 'road-service', 'road-minor', 'road-major'] as const
for (const layer of ROAD_ORDER) {
  const s = STROKE[layer]
  const d = lines[layer]?.join('')
  if (!d) continue
  if (s.casing) parts.push(`<path d="${d}" fill="none" stroke="${s.casing}" stroke-width="${s.width + 1.2}" stroke-linecap="round" stroke-linejoin="round"/>`)
  parts.push(`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width}" stroke-linecap="round" stroke-linejoin="round"/>`)
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<!-- Map data © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright). Generated by src/scripts/build-map.ts -->
${parts.join('\n')}
</svg>
`
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true })
fs.writeFileSync(OUT_FILE, svg)
console.log(`Land rings: ${landRings.length}`)
console.log('Features:', Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', '))
console.log(`Wrote ${path.relative(ROOT, OUT_FILE)} — ${(svg.length / 1024 / 1024).toFixed(2)} MB`)
