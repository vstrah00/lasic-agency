/**
 * Slugify that keeps Croatian letters readable instead of dropping them
 * ("Žedno" -> "zedno", not "edno"; "Čiovo" -> "ciovo").
 */
const MAP: Record<string, string> = { đ: 'dj', Đ: 'dj' }

export const toSlug = (value: string): string =>
  value
    .replace(/[đĐ]/g, (c) => MAP[c] ?? c)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/**
 * Lowercase, accent-free text for searching, so "ciovo", "Čiovo" and "ČIOVO" all match
 * the same listings on SQLite and Postgres alike.
 */
export const toSearchText = (value: string): string =>
  value
    .replace(/[đĐ]/g, 'dj')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Drop-in `slugify` for Payload's `slugField({ slugify })`. */
export const slugifyHr = ({ valueToSlugify }: { valueToSlugify?: unknown }) =>
  typeof valueToSlugify === 'string' ? toSlug(valueToSlugify) : undefined
