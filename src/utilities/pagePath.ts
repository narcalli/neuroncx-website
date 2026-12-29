import type { Page } from '@/payload-types'

/**
 * CMS page addresses, with nothing server-only, so the header and other
 * client components can use them. A page without a parent lives at /{slug}
 * (the home page at /). A cluster page sits under its pillar page at
 * /{pillar slug}/{slug}; the CMS stores that path as the last of the page's
 * breadcrumbs (neuroncx-cms src/collections/Pages/nesting.ts).
 */

export type PathPage = Pick<Page, 'slug' | 'parent' | 'breadcrumbs'>

const parentOf = (page: Pick<Page, 'parent'>): Page | null =>
  page.parent && typeof page.parent === 'object' ? page.parent : null

/** Whether the page sits under a pillar page. */
export const isCluster = (page: Pick<Page, 'parent'> | null | undefined): boolean => Boolean(page?.parent)

/**
 * A page's address on this site, or null when it has none (no slug yet).
 * A cluster page's comes from its stored breadcrumbs, else from its pillar's
 * slug when the pillar arrived as a whole record.
 */
export const pagePathOf = (page: PathPage | null | undefined): string | null => {
  if (!page?.slug) return null
  if (!isCluster(page)) return page.slug === 'home' ? '/' : `/${page.slug}`
  const stored = page.breadcrumbs?.at(-1)?.url
  if (typeof stored === 'string' && stored.startsWith('/')) return stored
  const pillar = parentOf(page)
  return pillar?.slug ? `/${pillar.slug}/${page.slug}` : null
}

/**
 * The address a link to a page or post goes to, or null when the linked
 * record did not arrive (a bare id) or has no slug. A page is linked at its
 * full path, which needs its parent and breadcrumbs: the CMS sends them with
 * every linked page (neuroncx-cms Pages defaultPopulate). A cluster page that
 * arrives without them falls back to /{slug}, which the CMS redirects.
 * Anything else is at /{collection}/{slug}, such as /posts/{slug}.
 */
export const docHref = (relationTo: string | null | undefined, value: unknown): string | null => {
  if (!value || typeof value !== 'object') return null
  const doc = value as Partial<PathPage>
  if (typeof doc.slug !== 'string' || !doc.slug) return null
  if (relationTo === 'pages') return pagePathOf(doc as PathPage) ?? `/${doc.slug}`
  return `/${relationTo}/${doc.slug}`
}
