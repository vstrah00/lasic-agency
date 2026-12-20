/**
 * Sample photos for the DEMO listings. Development only — never for the live site.
 *
 * Sources (chosen 2026-12-20, approved by the project owner):
 * - Unsplash (Unsplash licence: free, commercial use, credit optional — we credit anyway)
 * - Wikimedia Commons (CC BY / CC BY-SA / public domain — credit REQUIRED, shown on the listing page)
 *
 * Files are downloaded once into .cache/seed-photos/ (git-ignored) and re-used afterwards.
 */
import fs from 'node:fs'
import path from 'node:path'
import type { Payload } from 'payload'

type Role = 'gallery' | 'street' | 'street-render'
type Unsplash = { kind: 'unsplash'; photo: string; page: string }
type Commons = { kind: 'commons'; file: string; author: string; license: string }
export type DemoPhoto = (Unsplash | Commons) & { key: string; alt: string; role?: Role }

const u = (key: string, photo: string, slug: string, alt: string, role?: Role): DemoPhoto => ({
  kind: 'unsplash',
  key,
  photo,
  page: `https://unsplash.com/photos/${slug}`,
  alt,
  role,
})
const c = (key: string, file: string, author: string, license: string, alt: string): DemoPhoto => ({
  kind: 'commons',
  key,
  file,
  author,
  license,
  alt,
})

/** Photos per listing reference, in gallery order (first = cover). */
export const DEMO_PHOTOS: Record<string, DemoPhoto[]> = {
  'DEMO-101': [
    u('101-building', 'photo-1779487552425-65861889810b', 'u7LnnKsrZ8s', 'Modern white apartment building with long glass balconies', 'street'),
    c('101-view', 'Okrug Gornji, Croatia - panoramio.jpg', 'Kris Sliver', 'CC BY-SA 3.0', 'Sea view over the roofs of Okrug Gornji'),
    u('101-dining', 'photo-1779903726785-7cf25bed78f7', 'W3MckxPY6Mo', 'Dining area with a sea view'),
    u('101-bedroom', 'photo-1779870458288-95fd59cd2c5b', 'uXYHodDhiG4', 'Bright bedroom with a sea view'),
    u('101-bathroom', 'photo-1584622650111-993a426fbf0a', 'g51F6-WYzyU', 'Modern bathroom with a walk-in shower'),
  ],
  'DEMO-102': [
    u('102-house', 'photo-1686164748261-33e13eef70b6', 'JUh-heqpKms', 'Modern white three-storey townhouse'),
    c('102-trogir', 'Čiovo, Arbanija a Trogir.jpg', 'VitVit', 'CC BY-SA 4.0', 'Trogir seen from Čiovo at sunset'),
    u('102-living', 'photo-1745429523617-0d837856ca35', '-jk2BBoQxSk', 'Living room in neutral colours'),
    u('102-bedroom', 'photo-1765862835319-18fb6f8caff6', 'Yo28aVLWkdU', 'Minimalist bedroom'),
    u('102-bathroom', 'photo-1763485956310-55f3c0e822d5', '9OKuf13OidA', 'Bathroom with stone tiles and a wooden vanity'),
  ],
  'DEMO-103': [
    u('103-building', 'photo-1785632662536-be4251f51468', 'gSqoL6WVI3w', 'Apartment building with balconies'),
    c('103-village', 'Okrug Gornji, Čiovo.JPG', 'Damian Szczepaniak, Szczepan', 'CC BY-SA 3.0', 'Houses of Okrug Gornji'),
    u('103-kitchen', 'photo-1737233463795-34fccdfc67bb', 'Xx02G9SYjlY', 'Compact kitchen'),
  ],
  'DEMO-104': [
    u('104-villa', 'photo-1602343168117-bb8ffe3e2e9f', 'ylyn5r4vxcA', 'Modern white villa with a swimming pool', 'street'),
    u('104-pool', 'photo-1790276319705-915c2b5585c9', 'KlDS3A6-Lyo', 'Infinity pool overlooking the sea'),
    u('104-terrace', 'photo-1790276319738-f7b19d7f7e8c', 'Pc2SvS4ujCA', 'Covered terrace with sofas and a sea view'),
    c('104-view', 'Chorwacja, widok z Gornij Okrog na wyspę Solta.JPG', 'Rj1979', 'Public domain', 'View towards the island of Šolta'),
    u('104-living', 'photo-1785962019614-ad3166482c9f', 'PlRGFZKYxu0', 'Bright living space with large windows'),
    u('104-bedroom', 'photo-1616594039964-ae9021a400a0', 'RUvW1KGD9a4', 'Bedroom with an upholstered bed'),
    u('104-bathroom', 'photo-1733426107854-ee00a25d72a7', 'N03PjHWOEFA', 'Bathroom with a freestanding tub'),
  ],
  'DEMO-105': [
    u('105-render', 'photo-1783842228272-a4fcde5338f9', 'ZJze3_91t44', 'Visualisation of a new low-rise residential building', 'street-render'),
    u('105-living', 'photo-1745429523615-2a82c60bfc02', 'CBstGVEgTlw', 'Visualisation of the living room with open kitchen'),
    u('105-open-plan', 'photo-1783990349147-906f62b882c1', 'tqCfLSHgaIo', 'Visualisation of the open-plan living area'),
  ],
  'DEMO-106': [
    c('106-road', 'Road RASTIĆI - island Ciovo, foto A.Handzel - panoramio.jpg', 'fhu handart', 'CC BY-SA 3.0', 'Road through the hills of Čiovo'),
    c('106-figs', 'Chorwacja, figi na wyspie Ciovo.JPG', 'Rj1979', 'Public domain', 'Fig trees on Čiovo'),
    c('106-vines', 'Chorwacja, winorośla na wyspie Ciovo.JPG', 'Rj1979', 'Public domain', 'Vines on Čiovo'),
  ],
  'DEMO-107': [
    u('107-house', 'photo-1678575326996-a1bf09b86158', 'JwSo36TmqFA', 'Modern white two-storey family house'),
    c('107-arbanija', 'Čiovo, Arbanija 1.jpg', 'VitVit', 'CC BY-SA 4.0', 'The coast at Arbanija'),
    u('107-kitchen', 'photo-1649083048428-3d8ed23a3ce0', 'waqb5i0NrX8', 'Kitchen with a centre island'),
    u('107-living', 'photo-1692556215018-78caef2fb48f', 'x1b1SuGLH3Y', 'Living room with a large window'),
  ],
  'DEMO-108': [
    u('108-house', 'photo-1602523598510-c862c2a35382', 'si-ZGhtDMQI', 'White house with a terrace'),
    c('108-ciovo', 'Остров Чиово, Croatia - panoramio (2).jpg', 'Николай Максимович', 'CC BY 3.0', 'Čiovo seen across the water'),
    u('108-kitchen', 'photo-1653427603178-9a5d1bc21086', '99Sw9rxYhlQ', 'Kitchen with white cabinets'),
  ],
  'DEMO-109': [
    u('109-building', 'photo-1722421492323-eaf9c401befe', 'QSXDXnYE8WQ', 'Modern three-storey building with stone cladding'),
    u('109-terrace', 'photo-1790276319800-1414b81f8dcf', 'IWU6ROePwJQ', 'Roof terrace with a dining table and a sea view'),
    c('109-slatine', 'Slatine.jpg', 'Rudi Klingenberg', 'CC BY-SA 3.0', 'Slatine on Čiovo'),
  ],
  'DEMO-110': [
    u('110-building', 'photo-1779917748196-5341917bad2e', 'v4Di0A7aj3I', 'White apartment building with terraces and palm trees'),
    c('110-marina', 'Okrug Gornji Marina.jpg', 'Bolaasje', 'CC BY-SA 4.0', 'Marina on Čiovo'),
  ],
  'DEMO-111': [
    u('111-house', 'photo-1745761320791-5ae142edee8c', '_tEBCVrEnyo', 'Modern house among palm trees'),
    c('111-okrug-donji', 'Okrug Donji - panoramio.jpg', 'kresimir.krhac', 'CC BY-SA 3.0', 'Okrug Donji from the sea'),
  ],
  'DEMO-112': [
    u('112-waterfront', 'photo-1758652621457-796d2ba5fdf8', 'Mf7xwQrgekU', 'Waterfront with café tables'),
    u('112-cafe', 'photo-1760204372723-26c30c97ef4e', 'TO628n-X8Ak', 'Café terrace with umbrellas'),
  ],
}

const CACHE = path.join(process.cwd(), '.cache', 'seed-photos')
const UA = 'real-estate-site-sample-data/1.0 (local development)'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const fileFor = (p: DemoPhoto) => path.join(CACHE, `demo-${p.key}.jpg`)
const commonsPage = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`

async function commonsImageUrl(file: string): Promise<string> {
  const params = new URLSearchParams({
    action: 'query',
    titles: `File:${file}`,
    prop: 'imageinfo',
    iiprop: 'url',
    iiurlwidth: '1600',
    format: 'json',
  })
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`Commons API HTTP ${res.status}`)
  const data = (await res.json()) as { query?: { pages?: Record<string, { imageinfo?: { thumburl?: string; url?: string }[] }> } }
  const info = Object.values(data.query?.pages ?? {})[0]?.imageinfo?.[0]
  const url = info?.thumburl ?? info?.url
  if (!url) throw new Error(`No image URL for ${file}`)
  return url
}

const isJpeg = (buf: Buffer) => buf.length > 20_000 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff

async function download(p: DemoPhoto): Promise<void> {
  const target = fileFor(p)
  if (fs.existsSync(target)) return
  const url =
    p.kind === 'unsplash'
      ? `https://images.unsplash.com/${p.photo}?w=1600&q=80&fm=jpg&fit=max`
      : await commonsImageUrl(p.file)
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer())
      if (!isJpeg(buf)) throw new Error(`${p.key}: not a JPEG image (${buf.length} bytes) — skipped`)
      fs.writeFileSync(target, buf)
      return
    }
    if (res.status !== 429) throw new Error(`${p.key}: HTTP ${res.status}`)
    await sleep(5000 * attempt) // rate-limited: wait and retry
  }
  throw new Error(`${p.key}: still rate-limited`)
}

/** Downloads missing photos, adds them to the media library and attaches them to the DEMO listings. */
export async function attachDemoPhotos(payload: Payload, idsByRef: Record<string, number>) {
  fs.mkdirSync(CACHE, { recursive: true })
  let downloaded = 0
  let attached = 0
  for (const [ref, photos] of Object.entries(DEMO_PHOTOS)) {
    const propertyId = idsByRef[ref]
    if (!propertyId) continue
    const gallery: number[] = []
    let street: { image: number; isRender: boolean } | null = null

    for (const p of photos) {
      const had = fs.existsSync(fileFor(p))
      try {
        await download(p)
      } catch (e) {
        payload.logger.warn(`Photo ${p.key}: ${(e as Error).message}`)
        continue
      }
      if (!had) {
        downloaded++
        if (p.kind === 'commons') await sleep(1500) // be gentle with Wikimedia
      }

      const filename = path.basename(fileFor(p))
      const data = {
        alt: p.alt,
        credit: p.kind === 'unsplash' ? 'Unsplash' : `${p.author} · ${p.license}`,
        creditUrl: p.kind === 'unsplash' ? p.page : commonsPage(p.file),
      }
      const existing = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1 })
      const media = existing.docs[0]
        ? await payload.update({ collection: 'media', id: existing.docs[0].id, data })
        : await payload.create({ collection: 'media', data, filePath: fileFor(p) })
      gallery.push(media.id)
      if (p.role === 'street' || p.role === 'street-render') street = { image: media.id, isRender: p.role === 'street-render' }
    }

    await payload.update({
      collection: 'properties',
      id: propertyId,
      data: {
        gallery,
        ...(street ? { streetView: { image: street.image, isRender: street.isRender } } : {}),
        _status: 'published',
      },
    })
    attached += gallery.length
  }
  payload.logger.info(`Photos: ${downloaded} downloaded, ${attached} attached to sample listings`)
}
