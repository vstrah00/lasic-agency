import { site } from '@/config/site'
import type { Metadata } from 'next'
import { getServerSideURL } from './getURL'

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  description: site.tagline,
  images: [
    {
      // Made from brand/LA-logo.png by `npm run build:brand`
      url: `${getServerSideURL()}/brand/og-default.png`,
      width: 1200,
      height: 630,
      alt: site.name,
    },
  ],
  siteName: site.name,
  title: site.name,
}

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => {
  return {
    ...defaultOpenGraph,
    ...og,
    images: og?.images ? og.images : defaultOpenGraph.images,
  }
}
