/**
 * Processes media resource URL to ensure proper formatting
 * @param url The original URL from the resource
 * @param cacheTag Optional cache tag to append to the URL
 * @returns Properly formatted URL with cache tag if provided
 *
 * Local paths (e.g. `/api/media/file/image.webp`) are kept relative so
 * Next.js image optimization treats them as local rather than fetching
 * through `remotePatterns`, which blocks private IPs since Next.js 16.
 */
export const getMediaUrl = (url: string | null | undefined, cacheTag?: string | null): string => {
  if (!url) return ''

  if (cacheTag && cacheTag !== '') {
    cacheTag = encodeURIComponent(cacheTag)
  }

  // Hosted storage URLs already carry a query (e.g. `?prefix=media` from Vercel Blob): a second "?"
  // makes Vercel's image optimizer reject the request, so add the tag with "&" then.
  return cacheTag ? `${url}${url.includes('?') ? '&' : '?'}${cacheTag}` : url
}
