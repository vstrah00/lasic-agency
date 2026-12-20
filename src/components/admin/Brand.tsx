import React from 'react'

import { site } from '@/config/site'

/*
 * The agency logo in the admin (Payload `admin.components.graphics`).
 * Files are made from brand/LA-logo.png by `npm run build:brand`.
 * Admin components can't use the site's Tailwind classes, so styles are inline.
 */

/** Login and "create first user" pages. */
export const AdminLogo = () => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src="/brand/logo.png" alt={site.name} width={207} height={160} style={{ height: 160, width: 'auto' }} />
)

/** Small logo at the top of the admin menu / breadcrumbs. */
export const AdminIcon = () => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src="/brand/logo-small.png" alt={site.name} width={36} height={28} style={{ height: 28, width: 'auto' }} />
)
