import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { slugField } from 'payload'

import { authenticated } from '../../access/authenticated'
import { authenticatedOrPublished } from '../../access/authenticatedOrPublished'
import {
  AVAILABILITY,
  CONSTRUCTION,
  DEALS,
  ENERGY_CLASSES,
  FEATURES,
  PROPERTY_TYPES,
} from '../../lib/properties/options'
import { slugifyHr, toSearchText } from '../../utilities/slugifyHr'

/** Keeps `pricePerM2` in step with price and size, so it can be sorted and filtered fast. */
const computePricePerM2: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const price = data.price ?? originalDoc?.price
  const size = data.size ?? originalDoc?.size
  data.pricePerM2 = price && size ? Math.round(price / size) : null
  return data
}

/**
 * Hidden accent-free text (titles in every language, address, reference, place) that the
 * search box matches against — so "ciovo villa" finds a listing whichever language it's read in.
 */
const buildSearchText: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const get = (key: string) => data[key] ?? originalDoc?.[key]
  // Nested Local API calls that receive `req` overwrite req.locale; put it back afterwards,
  // otherwise this save would no longer know which language it is writing.
  const { locale: savingLocale, fallbackLocale } = req
  const restoreLocale = () => {
    req.locale = savingLocale
    req.fallbackLocale = fallbackLocale
  }

  let titles: Record<string, string> = {}
  if (originalDoc?.id) {
    try {
      const all = await req.payload.findByID({
        collection: 'properties',
        id: originalDoc.id,
        locale: 'all',
        depth: 0,
        draft: true,
        req,
      })
      if (all?.title && typeof all.title === 'object') titles = { ...(all.title as Record<string, string>) }
    } catch {
      // new or missing document: only the title being saved is known
    } finally {
      restoreLocale()
    }
  }
  if (data.title) titles[savingLocale ?? 'hr'] = data.title

  const location = get('location')
  const locationId = typeof location === 'object' && location !== null ? location.id : location
  let placeName = ''
  if (locationId) {
    try {
      const loc = await req.payload.findByID({ collection: 'locations', id: locationId, depth: 0, req })
      placeName = loc?.name ?? ''
    } catch {
      // location missing: search still works on the other fields
    } finally {
      restoreLocale()
    }
  }
  data.searchText = toSearchText(
    [...new Set(Object.values(titles)), get('address'), get('reference'), placeName].filter(Boolean).join(' '),
  )
  return data
}

export const Properties: CollectionConfig<'properties'> = {
  slug: 'properties',
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticatedOrPublished,
    update: authenticated,
  },
  defaultPopulate: {
    title: true,
    slug: true,
    price: true,
    pricePerM2: true,
    gallery: true,
    location: true,
  },
  admin: {
    group: 'Properties',
    useAsTitle: 'title',
    defaultColumns: ['title', 'location', 'type', 'price', 'availability', '_status', 'updatedAt'],
    listSearchableFields: ['title', 'reference', 'address'],
    preview: (data) => (data?.slug ? `/properties/${data.slug}` : null),
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true,
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Overview',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'type',
                  type: 'select',
                  options: PROPERTY_TYPES.map(({ label, value }) => ({ label, value })),
                  required: true,
                  defaultValue: 'apartment',
                  index: true,
                },
                {
                  name: 'construction',
                  type: 'select',
                  options: [...CONSTRUCTION],
                  admin: { description: 'Leave empty for land.' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'price',
                  type: 'number',
                  label: 'Price (€)',
                  required: true,
                  min: 0,
                  index: true,
                },
                {
                  name: 'size',
                  type: 'number',
                  label: 'Area (m²)',
                  required: true,
                  min: 1,
                  index: true,
                  admin: { description: 'Living area. For land, the plot area.' },
                },
                {
                  name: 'pricePerM2',
                  type: 'number',
                  label: 'Price per m² (€)',
                  index: true,
                  admin: {
                    readOnly: true,
                    description: 'Calculated automatically when you save.',
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bedrooms', type: 'number', min: 0 },
                { name: 'bathrooms', type: 'number', min: 0 },
                {
                  name: 'floor',
                  type: 'number',
                  admin: { description: '0 = ground floor' },
                },
                { name: 'floorsInBuilding', type: 'number', min: 1 },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'plotSize',
                  type: 'number',
                  label: 'Plot (m²)',
                  min: 0,
                  admin: { description: 'Houses, villas and land.' },
                },
                { name: 'yearBuilt', type: 'number', min: 1000, max: 2100 },
                {
                  name: 'energyClass',
                  type: 'select',
                  options: ENERGY_CLASSES,
                },
              ],
            },
            {
              name: 'features',
              type: 'select',
              hasMany: true,
              options: [...FEATURES],
            },
            {
              name: 'summary',
              type: 'textarea',
              localized: true,
              maxLength: 220,
              admin: { description: 'One or two sentences for listing cards and search engines.' },
            },
            {
              name: 'description',
              type: 'richText',
              localized: true,
            },
          ],
        },
        {
          label: 'Location',
          fields: [
            {
              name: 'location',
              type: 'relationship',
              relationTo: 'locations',
              required: true,
              index: true,
            },
            {
              name: 'address',
              type: 'text',
              admin: { description: 'Street address. Shown on the listing page (unless the exact location is hidden).' },
            },
            {
              name: 'locationPicker',
              type: 'ui',
              admin: {
                components: { Field: '@/components/admin/LocationPicker#LocationPicker' },
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'latitude',
                  type: 'number',
                  admin: { step: 0.00001, description: 'Used to place the pin on the area map.' },
                },
                { name: 'longitude', type: 'number', admin: { step: 0.00001 } },
                {
                  name: 'distanceToSea',
                  type: 'number',
                  label: 'Distance to sea (m)',
                  min: 0,
                  index: true,
                },
              ],
            },
            {
              name: 'exactLocation',
              type: 'checkbox',
              label: 'Show the exact location on the website',
              defaultValue: true,
              admin: {
                description:
                  'Untick to show only the settlement: the map pin and the Google/Apple Maps directions then point to the settlement centre, and the street address is hidden.',
              },
            },
          ],
        },
        {
          label: 'Photos & views',
          fields: [
            {
              name: 'gallery',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              admin: { description: 'The first photo is the cover image.' },
            },
            {
              name: 'floorPlans',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
            },
            {
              name: 'streetView',
              type: 'group',
              label: 'Street view',
              admin: {
                description:
                  'One view of the building from the street: a photo if it is finished, a render if it is not.',
              },
              fields: [
                { name: 'image', type: 'upload', relationTo: 'media' },
                {
                  name: 'isRender',
                  type: 'checkbox',
                  label: 'This is a render (building not finished yet)',
                },
                { name: 'caption', type: 'text', localized: true },
              ],
            },
            {
              name: 'virtualTourUrl',
              type: 'text',
              label: '360° tour link',
              admin: { description: 'Optional link to an external 360° tour.' },
            },
          ],
        },
      ],
    },
    {
      name: 'availability',
      type: 'select',
      options: [...AVAILABILITY],
      required: true,
      defaultValue: 'available',
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'deal',
      type: 'select',
      options: [...DEALS],
      required: true,
      defaultValue: 'sale',
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'reference',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Agency reference code, e.g. LA-1024.' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      admin: { position: 'sidebar' },
    },
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Used for "Newest" and "Oldest" sorting.',
      },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) => {
            if (siblingData._status === 'published' && !value) return new Date()
            return value
          },
        ],
      },
    },
    slugField({ slugify: slugifyHr }),
    {
      name: 'searchText',
      type: 'text',
      index: true,
      admin: { hidden: true },
    },
  ],
  hooks: {
    beforeChange: [computePricePerM2, buildSearchText],
  },
  versions: {
    drafts: true,
    maxPerDoc: 30,
  },
}
