/**
 * Seeds locations (real settlements, coordinates from OpenStreetMap) and SAMPLE listings.
 *
 *   npm run seed:properties
 *
 * Safe to run again: locations are upserted by slug, and every listing whose
 * reference starts with "DEMO-" is deleted and recreated. Real listings are never touched.
 */
import { getPayload } from 'payload'

import config from '../payload.config'
import { toSlug } from '../utilities/slugifyHr'
import { attachDemoPhotos } from './seed-data/photos'

type LocationSeed = {
  name: string
  slug: string
  municipality: 'trogir' | 'okrug'
  latitude: number
  longitude: number
  order: number
}

const LOCATIONS: LocationSeed[] = [
  { name: 'Trogir', slug: 'trogir', municipality: 'trogir', latitude: 43.51641, longitude: 16.24972, order: 10 },
  { name: 'Čiovo (Balan)', slug: 'ciovo-balan', municipality: 'trogir', latitude: 43.5122, longitude: 16.25508, order: 20 },
  { name: 'Mastrinka', slug: 'mastrinka', municipality: 'trogir', latitude: 43.51224, longitude: 16.28311, order: 30 },
  { name: 'Žedno', slug: 'zedno', municipality: 'trogir', latitude: 43.50472, longitude: 16.2895, order: 40 },
  { name: 'Arbanija', slug: 'arbanija', municipality: 'trogir', latitude: 43.51277, longitude: 16.30169, order: 50 },
  { name: 'Slatine', slug: 'slatine', municipality: 'trogir', latitude: 43.49944, longitude: 16.33509, order: 60 },
  { name: 'Okrug Gornji', slug: 'okrug-gornji', municipality: 'okrug', latitude: 43.49352, longitude: 16.2642, order: 10 },
  { name: 'Okrug Donji', slug: 'okrug-donji', municipality: 'okrug', latitude: 43.49727, longitude: 16.22015, order: 20 },
]

type ListingSeed = {
  ref: string
  title: string
  location: string
  type: 'apartment' | 'house' | 'villa' | 'land' | 'commercial'
  construction?: 'existing' | 'new-build' | 'under-construction' | 'off-plan'
  price: number
  size: number
  bedrooms?: number
  bathrooms?: number
  floor?: number
  floorsInBuilding?: number
  plotSize?: number
  yearBuilt?: number
  distanceToSea: number
  features: string[]
  lat: number
  lng: number
  daysAgo: number
  availability?: 'available' | 'reserved'
  /** false = website shows only the settlement, not the exact spot */
  exact?: boolean
  summary: string
}

const LISTINGS: ListingSeed[] = [
  { ref: 'DEMO-101', title: 'Sea-view 2-bedroom apartment with terrace', location: 'okrug-gornji', type: 'apartment', construction: 'new-build', price: 365000, size: 74, bedrooms: 2, bathrooms: 1, floor: 2, floorsInBuilding: 3, yearBuilt: 2025, distanceToSea: 150, features: ['sea-view', 'terrace', 'parking', 'air-conditioning', 'elevator'], lat: 43.4925, lng: 16.2655, daysAgo: 2, summary: 'Bright corner apartment in a finished new building, with a covered terrace facing the sea.' },
  { ref: 'DEMO-102', title: 'Modern townhouse near Trogir old town', location: 'trogir', type: 'house', construction: 'new-build', price: 640000, size: 118, bedrooms: 3, bathrooms: 2, floorsInBuilding: 3, plotSize: 140, yearBuilt: 2025, distanceToSea: 150, features: ['terrace', 'parking', 'air-conditioning'], lat: 43.5178, lng: 16.2461, daysAgo: 12, summary: 'New three-storey townhouse with a roof terrace, a short walk from the old town bridge.' },
  { ref: 'DEMO-103', title: 'Studio apartment near Okrug beach', location: 'okrug-gornji', type: 'apartment', construction: 'existing', price: 149000, size: 32, bedrooms: 0, bathrooms: 1, floor: 1, floorsInBuilding: 2, yearBuilt: 2008, distanceToSea: 60, features: ['balcony', 'air-conditioning', 'furnished'], lat: 43.4938, lng: 16.2602, daysAgo: 1, summary: 'Furnished studio a short walk from the beach, rented out to guests until now.' },
  { ref: 'DEMO-104', title: 'Modern villa with pool and panoramic sea view', location: 'okrug-donji', type: 'villa', construction: 'new-build', price: 1350000, size: 240, bedrooms: 4, bathrooms: 4, plotSize: 620, yearBuilt: 2025, distanceToSea: 250, features: ['sea-view', 'pool', 'garage', 'parking', 'terrace', 'garden', 'air-conditioning'], lat: 43.4968, lng: 16.2215, daysAgo: 6, summary: 'Four-bedroom villa on a terraced plot with an infinity pool and open views to the west.' },
  { ref: 'DEMO-105', title: '3-bedroom apartment in a new building, Mastrinka', location: 'mastrinka', type: 'apartment', construction: 'under-construction', price: 398000, size: 96, bedrooms: 3, bathrooms: 2, floor: 1, floorsInBuilding: 3, yearBuilt: 2027, distanceToSea: 400, features: ['parking', 'terrace', 'elevator', 'air-conditioning'], lat: 43.5118, lng: 16.2826, daysAgo: 4, summary: 'Family apartment in a small building due for completion next year, with two parking spaces.' },
  { ref: 'DEMO-106', title: 'Building plot with sea view', location: 'zedno', type: 'land', price: 98000, size: 820, distanceToSea: 900, features: ['sea-view'], lat: 43.504, lng: 16.29, daysAgo: 20, summary: 'Building land on the hill above Čiovo with road access and views over the Trogir channel.' },
  { ref: 'DEMO-107', title: 'Family house with garden in Arbanija', location: 'arbanija', type: 'house', construction: 'existing', price: 520000, size: 165, bedrooms: 4, bathrooms: 2, plotSize: 410, yearBuilt: 2004, distanceToSea: 300, features: ['garden', 'parking', 'terrace', 'sea-view'], lat: 43.513, lng: 16.301, daysAgo: 25, exact: false, summary: 'Detached house with a mature garden, two terraces and space for three cars.' },
  { ref: 'DEMO-108', title: 'Ground-floor apartment with garden, Čiovo', location: 'ciovo-balan', type: 'apartment', construction: 'existing', price: 235000, size: 58, bedrooms: 1, bathrooms: 1, floor: 0, floorsInBuilding: 2, yearBuilt: 2011, distanceToSea: 350, features: ['garden', 'parking', 'air-conditioning'], lat: 43.512, lng: 16.2555, daysAgo: 9, summary: 'One-bedroom apartment with its own garden, ten minutes on foot from the old town bridge.' },
  { ref: 'DEMO-109', title: 'Penthouse with roof terrace in Slatine', location: 'slatine', type: 'apartment', construction: 'new-build', price: 545000, size: 112, bedrooms: 3, bathrooms: 2, floor: 3, floorsInBuilding: 3, yearBuilt: 2026, distanceToSea: 120, features: ['sea-view', 'terrace', 'elevator', 'parking', 'air-conditioning'], lat: 43.4995, lng: 16.3345, daysAgo: 3, summary: 'Top-floor apartment with a private roof terrace and sea views on two sides.' },
  { ref: 'DEMO-110', title: 'Two-bedroom apartment by Trogir marina', location: 'trogir', type: 'apartment', construction: 'existing', price: 298000, size: 68, bedrooms: 2, bathrooms: 1, floor: 2, floorsInBuilding: 4, yearBuilt: 1998, distanceToSea: 50, features: ['balcony', 'elevator', 'air-conditioning'], lat: 43.516, lng: 16.247, daysAgo: 15, availability: 'reserved', summary: 'Second-floor apartment across the channel from the old town, with a balcony over the marina.' },
  { ref: 'DEMO-111', title: 'Modern house with sea view, Okrug Donji', location: 'okrug-donji', type: 'house', construction: 'new-build', price: 480000, size: 140, bedrooms: 3, bathrooms: 2, plotSize: 300, yearBuilt: 2023, distanceToSea: 200, features: ['sea-view', 'terrace', 'garden', 'parking', 'air-conditioning'], lat: 43.4975, lng: 16.219, daysAgo: 30, summary: 'Two-storey modern house with a large terrace, a garden and open views over the sea.' },
  { ref: 'DEMO-112', title: 'Commercial space on the Čiovo waterfront', location: 'ciovo-balan', type: 'commercial', construction: 'existing', price: 310000, size: 85, floor: 0, floorsInBuilding: 3, yearBuilt: 2006, distanceToSea: 20, features: ['air-conditioning'], lat: 43.5125, lng: 16.253, daysAgo: 18, summary: 'Street-level unit facing the promenade, currently fitted out as a café.' },
]

/** Croatian and German text for the sample listings (English is in LISTINGS). */
const TRANSLATIONS: Record<string, { hr: [string, string]; de: [string, string] }> = {
  'DEMO-101': {
    hr: ['Stan s dvije spavaće sobe, terasom i pogledom na more', 'Svijetao kutni stan u dovršenoj novogradnji, s natkrivenom terasom okrenutom prema moru.'],
    de: ['Wohnung mit 2 Schlafzimmern, Terrasse und Meerblick', 'Helle Eckwohnung in einem fertiggestellten Neubau mit überdachter Terrasse zum Meer.'],
  },
  'DEMO-102': {
    hr: ['Moderna kuća u nizu blizu stare jezgre Trogira', 'Nova trokatnica s krovnom terasom, nekoliko minuta hoda od mosta prema staroj jezgri.'],
    de: ['Modernes Reihenhaus nahe der Altstadt von Trogir', 'Neues dreigeschossiges Reihenhaus mit Dachterrasse, wenige Gehminuten von der Brücke zur Altstadt.'],
  },
  'DEMO-103': {
    hr: ['Garsonijera blizu plaže u Okrugu', 'Namještena garsonijera nekoliko minuta hoda od plaže, do sada iznajmljivana gostima.'],
    de: ['Studio-Apartment nahe dem Strand von Okrug', 'Möbliertes Studio wenige Gehminuten vom Strand, bisher an Gäste vermietet.'],
  },
  'DEMO-104': {
    hr: ['Moderna vila s bazenom i panoramskim pogledom na more', 'Vila s četiri spavaće sobe na terasastom zemljištu, s infinity bazenom i otvorenim pogledom prema zapadu.'],
    de: ['Moderne Villa mit Pool und Panorama-Meerblick', 'Villa mit vier Schlafzimmern auf einem Terrassengrundstück, mit Infinity-Pool und freiem Blick nach Westen.'],
  },
  'DEMO-105': {
    hr: ['Stan s tri spavaće sobe u novogradnji, Mastrinka', 'Obiteljski stan u manjoj zgradi koja se dovršava sljedeće godine, s dva parkirna mjesta.'],
    de: ['Wohnung mit 3 Schlafzimmern im Neubau, Mastrinka', 'Familienwohnung in einem kleinen Gebäude, das nächstes Jahr fertig wird, mit zwei Stellplätzen.'],
  },
  'DEMO-106': {
    hr: ['Građevinsko zemljište s pogledom na more', 'Građevinsko zemljište na brežuljku iznad Čiova, s pristupnom cestom i pogledom na trogirski kanal.'],
    de: ['Baugrundstück mit Meerblick', 'Baugrundstück auf dem Hügel über Čiovo mit Straßenanbindung und Blick auf den Kanal von Trogir.'],
  },
  'DEMO-107': {
    hr: ['Obiteljska kuća s vrtom u Arbaniji', 'Samostojeća kuća s uređenim vrtom, dvije terase i mjestom za tri automobila.'],
    de: ['Einfamilienhaus mit Garten in Arbanija', 'Freistehendes Haus mit eingewachsenem Garten, zwei Terrassen und Platz für drei Autos.'],
  },
  'DEMO-108': {
    hr: ['Prizemni stan s vrtom, Čiovo', 'Stan s jednom spavaćom sobom i vlastitim vrtom, deset minuta hoda od mosta prema staroj jezgri.'],
    de: ['Erdgeschosswohnung mit Garten, Čiovo', 'Wohnung mit einem Schlafzimmer und eigenem Garten, zehn Gehminuten von der Brücke zur Altstadt.'],
  },
  'DEMO-109': {
    hr: ['Penthouse s krovnom terasom u Slatinama', 'Stan na zadnjem katu s privatnom krovnom terasom i pogledom na more s dvije strane.'],
    de: ['Penthouse mit Dachterrasse in Slatine', 'Wohnung im obersten Stock mit privater Dachterrasse und Meerblick nach zwei Seiten.'],
  },
  'DEMO-110': {
    hr: ['Stan s dvije spavaće sobe uz trogirsku marinu', 'Stan na drugom katu preko kanala od stare jezgre, s balkonom iznad marine.'],
    de: ['Wohnung mit 2 Schlafzimmern an der Marina Trogir', 'Wohnung im zweiten Stock gegenüber der Altstadt, mit Balkon über der Marina.'],
  },
  'DEMO-111': {
    hr: ['Moderna kuća s pogledom na more, Okrug Donji', 'Moderna kuća na dvije etaže s velikom terasom, vrtom i otvorenim pogledom na more.'],
    de: ['Modernes Haus mit Meerblick, Okrug Donji', 'Modernes zweigeschossiges Haus mit großer Terrasse, Garten und freiem Meerblick.'],
  },
  'DEMO-112': {
    hr: ['Poslovni prostor na čiovskoj rivi', 'Prizemni prostor okrenut prema šetnici, trenutačno uređen kao kafić.'],
    de: ['Gewerbefläche an der Uferpromenade von Čiovo', 'Ebenerdige Einheit zur Promenade hin, derzeit als Café eingerichtet.'],
  },
}

const SAMPLE_NOTE = {
  hr: 'Primjer oglasa za razvoj — nije stvarna nekretnina.',
  en: 'Sample listing for development — not a real property.',
  de: 'Beispielinserat für die Entwicklung — keine echte Immobilie.',
}

/** Rich text with one paragraph per string. */
const richText = (paragraphs: string[]) => ({
  root: {
    type: 'root',
    format: '' as const,
    indent: 0,
    version: 1,
    direction: 'ltr' as const,
    children: paragraphs.map((text) => ({
      type: 'paragraph',
      format: '' as const,
      indent: 0,
      version: 1,
      direction: 'ltr' as const,
      textFormat: 0,
      textStyle: '',
      children: [{ type: 'text', text, format: 0, style: '', mode: 'normal', detail: 0, version: 1 }],
    })),
  },
})

/** The details buyers on this coast look for, written per language from the listing's data. */
const DETAILS = {
  hr: {
    standard: 'Visoki standard gradnje: podno grijanje, klima uređaj u svakoj prostoriji i PVC stolarija s električnim roletama.',
    parking: 'Parkiranje je uključeno u cijenu.',
    garden: 'Nekretnina ima vlastiti vrt.',
    pool: 'Privatni bazen.',
    sea: (d: number) => `More je udaljeno ${d} m.`,
  },
  en: {
    standard: 'Built to a high standard: underfloor heating, air conditioning in every room and PVC windows with electric shutters.',
    parking: 'Parking is included in the price.',
    garden: 'The property has its own garden.',
    pool: 'Private swimming pool.',
    sea: (d: number) => `The sea is ${d} m away.`,
  },
  de: {
    standard: 'Hochwertige Ausstattung: Fußbodenheizung, Klimaanlage in jedem Raum und PVC-Fenster mit elektrischen Rollläden.',
    parking: 'Parken ist im Preis inbegriffen.',
    garden: 'Zur Immobilie gehört ein eigener Garten.',
    pool: 'Privater Pool.',
    sea: (d: number) => `Das Meer ist ${d} m entfernt.`,
  },
}

const description = (l: ListingSeed, locale: 'hr' | 'en' | 'de', summary: string) => {
  const t = DETAILS[locale]
  const details = [
    l.construction === 'new-build' || l.construction === 'under-construction' ? t.standard : null,
    l.features.includes('parking') ? t.parking : null,
    l.features.includes('garden') ? t.garden : null,
    l.features.includes('pool') ? t.pool : null,
    t.sea(l.distanceToSea),
  ].filter(Boolean) as string[]
  return richText([summary, details.join(' '), SAMPLE_NOTE[locale]])
}

const payload = await getPayload({ config })

const locationIds: Record<string, number> = {}
for (const loc of LOCATIONS) {
  const existing = await payload.find({
    collection: 'locations',
    where: { slug: { equals: loc.slug } },
    limit: 1,
  })
  const data = { ...loc, generateSlug: false }
  const doc = existing.docs[0]
    ? await payload.update({ collection: 'locations', id: existing.docs[0].id, data })
    : await payload.create({ collection: 'locations', data })
  locationIds[loc.slug] = doc.id
}
payload.logger.info(`Locations ready: ${Object.keys(locationIds).length}`)

const removed = await payload.delete({
  collection: 'properties',
  where: { reference: { like: 'DEMO-' } },
})
payload.logger.info(`Removed ${removed.docs.length} old sample listings`)

const idsByRef: Record<string, number> = {}
for (const l of LISTINGS) {
  const text = { en: [l.title, l.summary] as [string, string], ...TRANSLATIONS[l.ref] }
  // Croatian is the default language: create in Croatian, then add English and German.
  const doc = await payload.create({
    collection: 'properties',
    locale: 'hr',
    data: {
      title: text.hr[0],
      summary: text.hr[1],
      description: description(l, 'hr', text.hr[1]),
      slug: toSlug(l.title),
      generateSlug: false,
      reference: l.ref,
      type: l.type,
      construction: l.construction,
      price: l.price,
      size: l.size,
      bedrooms: l.bedrooms,
      bathrooms: l.bathrooms,
      floor: l.floor,
      floorsInBuilding: l.floorsInBuilding,
      plotSize: l.plotSize,
      yearBuilt: l.yearBuilt,
      distanceToSea: l.distanceToSea,
      features: l.features as never,
      location: locationIds[l.location],
      latitude: l.lat,
      longitude: l.lng,
      exactLocation: l.exact ?? true,
      availability: l.availability ?? 'available',
      deal: 'sale',
      publishedAt: new Date(Date.now() - l.daysAgo * 86_400_000).toISOString(),
      _status: 'published',
    },
  })
  idsByRef[l.ref] = doc.id
  for (const locale of ['en', 'de'] as const) {
    await payload.update({
      collection: 'properties',
      id: doc.id,
      locale,
      data: {
        title: text[locale][0],
        summary: text[locale][1],
        description: description(l, locale, text[locale][1]),
        _status: 'published',
      },
    })
  }
}
payload.logger.info(`Created ${LISTINGS.length} sample listings`)

// Sample photos (Unsplash + Wikimedia Commons, credited). Downloaded once into .cache/seed-photos/.
await attachDemoPhotos(payload, idsByRef)
process.exit(0)
