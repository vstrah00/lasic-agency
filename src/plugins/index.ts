import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { nestedDocsPlugin } from '@payloadcms/plugin-nested-docs'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { searchPlugin } from '@payloadcms/plugin-search'
import { s3Storage } from '@payloadcms/storage-s3'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { Plugin } from 'payload'
import { revalidateRedirects } from '@/hooks/revalidateRedirects'
import { GenerateTitle, GenerateURL } from '@payloadcms/plugin-seo/types'
import { FixedToolbarFeature, HeadingFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { searchFields } from '@/search/fieldOverrides'
import { beforeSyncWithSearch } from '@/search/beforeSync'

import { Page, Post } from '@/payload-types'
import { getServerSideURL } from '@/utilities/getURL'
import { site } from '@/config/site'

const generateTitle: GenerateTitle<Post | Page> = ({ doc }) => {
  return doc?.title ? `${doc.title} | ${site.name}` : site.name
}

const generateURL: GenerateURL<Post | Page> = ({ doc }) => {
  const url = getServerSideURL()

  return doc?.slug ? `${url}/${doc.slug}` : url
}

/**
 * Photo storage. Locally, uploads go to public/media. When S3_BUCKET is set (hosting),
 * they go to an S3-compatible bucket — we use Cloudflare R2 — because serverless hosts
 * have no lasting disk.
 */
const s3PublicUrl = process.env.S3_PUBLIC_URL?.replace(/\/$/, '')
const mediaStorage = s3Storage({
  enabled: Boolean(process.env.S3_BUCKET),
  // Same database columns whether storage is on or off, so SQLite and Postgres schemas match.
  alwaysInsertFields: true,
  bucket: process.env.S3_BUCKET || '',
  config: {
    endpoint: process.env.S3_ENDPOINT, // R2: https://<account-id>.r2.cloudflarestorage.com
    region: process.env.S3_REGION || 'auto',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
    },
    forcePathStyle: true,
  },
  // Browser uploads straight to the bucket, so big photos aren't blocked by Vercel's 4.5 MB request limit.
  clientUploads: true,
  collections: {
    media: {
      prefix: 'media',
      // Serve photos straight from the bucket's public domain (fast, no server cost).
      ...(s3PublicUrl
        ? {
            disablePayloadAccessControl: true as const,
            generateFileURL: ({ filename, prefix }) =>
              `${s3PublicUrl}/${[prefix, filename].filter(Boolean).join('/')}`,
          }
        : {}),
    },
  },
})

/**
 * Alternative photo storage for the simplest Vercel setup: Vercel Blob (Vercel → Storage → Blob
 * sets BLOB_READ_WRITE_TOKEN). Used only when no S3/R2 bucket is configured.
 */
const blobStorage = vercelBlobStorage({
  enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN) && !process.env.S3_BUCKET,
  alwaysInsertFields: true,
  token: process.env.BLOB_READ_WRITE_TOKEN,
  // Browser uploads straight to Blob, so big photos aren't blocked by Vercel's 4.5 MB request limit.
  clientUploads: true,
  collections: { media: { prefix: 'media' } },
})

export const plugins: Plugin[] = [
  mediaStorage,
  blobStorage,
  redirectsPlugin({
    collections: ['pages', 'posts'],
    overrides: {
      // @ts-expect-error - This is a valid override, mapped fields don't resolve to the same type
      fields: ({ defaultFields }) => {
        return defaultFields.map((field) => {
          if ('name' in field && field.name === 'from') {
            return {
              ...field,
              admin: {
                description: 'You will need to rebuild the website when changing this field.',
              },
            }
          }
          return field
        })
      },
      hooks: {
        afterChange: [revalidateRedirects],
      },
    },
  }),
  nestedDocsPlugin({
    collections: ['categories'],
    generateURL: (docs) => docs.reduce((url, doc) => `${url}/${doc.slug}`, ''),
  }),
  seoPlugin({
    generateTitle,
    generateURL,
  }),
  formBuilderPlugin({
    fields: {
      payment: false,
    },
    formOverrides: {
      fields: ({ defaultFields }) => {
        return defaultFields.map((field) => {
          if ('name' in field && field.name === 'confirmationMessage') {
            return {
              ...field,
              editor: lexicalEditor({
                features: ({ rootFeatures }) => {
                  return [
                    ...rootFeatures,
                    FixedToolbarFeature(),
                    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                  ]
                },
              }),
            }
          }
          return field
        })
      },
    },
  }),
  searchPlugin({
    collections: ['posts'],
    beforeSync: beforeSyncWithSearch,
    searchOverrides: {
      fields: ({ defaultFields }) => {
        return [...defaultFields, ...searchFields]
      },
    },
  }),
]
