/**
 * Agency details used across the site. Placeholders are marked TODO — see PLAN.md "Open questions".
 */
export const site = {
  name: 'Lasić Agency', // from the agency's logo (brand/LA-logo.png)
  tagline: 'Homes for sale in Trogir & Okrug',
  email: '' as string, // TODO: agency email for viewing requests
  phone: '' as string, // TODO: agency phone, international format e.g. +385 21 000 000
  areas: [
    { label: 'Trogir', value: 'trogir' },
    { label: 'Okrug', value: 'okrug' },
  ],
} as const
