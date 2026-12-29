import { draftMode } from 'next/headers'
import { cache } from 'react'

import type { Page } from '@/payload-types'
import { CMS_TAG, getBySlug, getMany } from '@/utilities/cms'

import { isCluster, pagePathOf, type PathPage } from './pagePath'
import { hiddenFromSearch } from './searchVisibility'

/** CMS pages: queries, the sitemap entries, and their addresses (pagePath.ts). */
export { isCluster, pagePathOf }

/** Of the pages a path query returned, the one whose own address is that path. */
export const pickByPath = <T extends PathPage>(docs: T[], path: string): T | null =>
  docs.find((d) => isCluster(d) && pagePathOf(d) === path) ?? null

/**
 * The page at /{slug}, published or (in draft mode) its latest draft. `cache`
 * keeps one request per render, shared by the page and its metadata.
 */
export const queryPageBySlug = cache(async (slug: string): Promise<Page | null> => {
  const { isEnabled: draft } = await draftMode()
  return getBySlug<Page>('pages', slug, { draft, depth: 2, tags: [CMS_TAG, `page-${slug}`] })
})

/** The cluster page whose stored path is this one, such as /higher-education/fees. */
export const queryPageByPath = cache(async (path: string): Promise<Page | null> => {
  const { isEnabled: draft } = await draftMode()
  const slug = path.split('/').pop() || ''
  const docs = await getMany<Page>(
    'pages',
    {
      'where[breadcrumbs.url][equals]': path,
      limit: 5,
      depth: 2,
      ...(draft ? { draft: 'true' } : {}),
    },
    { draft, tags: [CMS_TAG, `page-${slug}`] },
  )
  return pickByPath(docs, path)
})

/**
 * Paths the site's own routes answer before the CMS pages do
 * (src/app/(frontend)): a page or pillar with one of these slugs is shadowed
 * there, so it is never listed in the sitemap.
 */
// integrations and integration: the CMS pages the Integrations master replaced (/integration redirects).
const OWN_FIRST_LEVEL = ['posts', 'bot-swarm', 'integrations', 'integration']
const OWN_SECOND_LEVEL = ['posts', 'bot-swarm', 'customers', 'integrations', 'next', 'api', 'dev']

const shadowed = (path: string): boolean => {
  const [first, ...rest] = path.split('/').filter(Boolean)
  if (!first) return false
  return rest.length ? OWN_SECOND_LEVEL.includes(first) : OWN_FIRST_LEVEL.includes(first)
}

/** Sitemap entries for published pages, each at its full path. Hidden from search engines: left out. */
export const pageSitemapEntries = (
  pages: (PathPage & Pick<Page, 'meta'> & { updatedAt?: string | null })[],
  origin: string,
): { loc: string; lastmod?: string }[] =>
  pages.flatMap((p) => {
    const path = pagePathOf(p)
    if (!path || shadowed(path) || hiddenFromSearch(p)) return []
    return [{ loc: path === '/' ? `${origin}/` : `${origin}${path}`, ...(p.updatedAt ? { lastmod: p.updatedAt } : {}) }]
  })
