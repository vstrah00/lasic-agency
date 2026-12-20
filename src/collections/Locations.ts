import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'
import { MUNICIPALITIES } from '../lib/properties/options'
import { slugifyHr } from '../utilities/slugifyHr'

/**
 * Settlements / neighbourhoods a property can belong to (Okrug Gornji, Mastrinka, …).
 * Used for the location filter and, later, for the custom area map.
 */
export const Locations: CollectionConfig<'locations'> = {
  slug: 'locations',
  access: {
    create: authenticated,
    delete: authenticated,
    read: anyone,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['name', 'municipality', 'order', 'updatedAt'],
    useAsTitle: 'name',
    group: 'Properties',
  },
  defaultSort: 'order',
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'municipality',
      type: 'select',
      options: [...MUNICIPALITIES],
      required: true,
      defaultValue: 'trogir',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'latitude',
          type: 'number',
          admin: { step: 0.00001, description: 'Centre of the settlement, e.g. 43.49352' },
        },
        {
          name: 'longitude',
          type: 'number',
          admin: { step: 0.00001, description: 'e.g. 16.26420' },
        },
      ],
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 100,
      admin: {
        position: 'sidebar',
        description: 'Lower numbers are listed first in the search filters.',
      },
    },
    slugField({ useAsSlug: 'name', slugify: slugifyHr }),
  ],
}
