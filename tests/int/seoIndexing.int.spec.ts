import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { blogPosting, softwareApplication } from '@/utilities/jsonLd'
import { pageSitemapEntries } from '@/utilities/pages'
import { hiddenFromSearch, robotsFor } from '@/utilities/searchVisibility'
import { DEFAULT_DESCRIPTION } from '@/utilities/siteDefaults'
import { customerEntries, integrationEntries, postEntries } from '@/utilities/sitemapEntries'

/**
 * Hide from search engines (meta.noIndex), the sitemap's integration,
 * customer and post pages, the default description, and the software and
 * blog post structured data.
 */

vi.mock('next/headers', () => ({
  draftMode: async () => ({ isEnabled: false }),
  cookies: async () => ({ get: () => undefined }),
}))

const SITE = 'https://www.example.test'
const hidden = { meta: { noIndex: true } }

let replies: Record<string, unknown> = {}
beforeEach(() => {
  replies = {}
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL) => {
      const url = String(input)
      const key = Object.keys(replies).find((k) => url.includes(k))
      return { ok: true, status: 200, json: async () => (key ? replies[key] : { docs: [] }) }
    }),
  )
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('hide from search engines', () => {
  it('marks a hidden page noindex, follow, and leaves others alone', () => {
    expect(hiddenFromSearch(hidden)).toBe(true)
    expect(hiddenFromSearch({ meta: { noIndex: false } })).toBe(false)
    expect(hiddenFromSearch(null)).toBe(false)
    expect(robotsFor(hidden)).toEqual({ robots: { index: false, follow: true } })
    expect(robotsFor({ meta: {} })).toEqual({})
  })

  it("reaches a CMS page's metadata", async () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', SITE)
    vi.stubEnv('CMS_URL', 'https://cms.test')
    const { generateMeta } = await import('@/utilities/generateMeta')
    const meta = await generateMeta({ doc: { slug: 'test-page', title: 'Test', meta: { noIndex: true } }, path: '/test-page' })
    expect(meta.robots).toEqual({ index: false, follow: true })
    expect((await generateMeta({ doc: { slug: 'fees', title: 'Fees' }, path: '/fees' })).robots).toBeUndefined()
  })

  it('keeps a hidden page out of the pages sitemap', () => {
    const pages = [
      { slug: 'home', updatedAt: '2026-11-01' },
      { slug: 'test-page', ...hidden },
      { slug: 'fees', meta: { noIndex: false } },
    ] as any[]
    expect(pageSitemapEntries(pages, SITE).map((e) => e.loc)).toEqual([`${SITE}/`, `${SITE}/fees`])
  })
})

describe('sitemap pages outside the content collections', () => {
  it('lists integrations with a page of their own, by the page rule', () => {
    const docs = [
      { slug: 'docpulse', status: 'live', hasOwnPage: true, updatedAt: '2026-11-02' },
      { slug: 'planned-one', status: 'planned', hasOwnPage: true },
      { slug: 'no-page', status: 'live', hasOwnPage: false },
      { slug: 'hidden-one', status: 'live', hasOwnPage: true, ...hidden },
    ] as any[]
    expect(integrationEntries(docs, SITE)).toEqual([{ loc: `${SITE}/integrations/docpulse`, lastmod: '2026-11-02' }])
  })

  it('lists customers with a page of their own, and posts by slug', () => {
    const customers = [
      { name: 'Ovum Hospitals', slug: 'ovum', hasOwnPage: true },
      { name: 'Quiet one', slug: 'quiet', hasOwnPage: false },
      { name: '', slug: 'nameless', hasOwnPage: true },
    ] as any[]
    expect(customerEntries(customers, SITE).map((e) => e.loc)).toEqual([`${SITE}/customers/ovum`])
    const posts = [{ slug: 'four-flows', updatedAt: '2026-10-01' }, { slug: 'draft-ish', ...hidden }, { slug: '' }] as any[]
    expect(postEntries(posts, SITE)).toEqual([{ loc: `${SITE}/posts/four-flows`, lastmod: '2026-10-01' }])
  })

  it('come out in content-sitemap.xml, without hidden entries', async () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', SITE)
    vi.stubEnv('CMS_URL', 'https://cms.test')
    replies['/api/integrations?'] = {
      docs: [
        { slug: 'docpulse', status: 'live', hasOwnPage: true },
        { slug: 'hidden-one', status: 'live', hasOwnPage: true, ...hidden },
      ],
    }
    replies['/api/customers?'] = { docs: [{ name: 'Ovum', slug: 'ovum', hasOwnPage: true }] }
    replies['/api/posts?'] = { docs: [{ slug: 'four-flows' }] }
    const { GET } = await import('@/app/(frontend)/content-sitemap.xml/route')
    const xml = await (await GET(new Request(`${SITE}/content-sitemap.xml`))).text()
    expect(xml).toContain(`<loc>${SITE}/integrations/docpulse</loc>`)
    expect(xml).toContain(`<loc>${SITE}/customers/ovum</loc>`)
    expect(xml).toContain(`<loc>${SITE}/posts</loc>`)
    expect(xml).toContain(`<loc>${SITE}/posts/four-flows</loc>`)
    expect(xml).not.toContain('hidden-one')
  })
})

describe('the default description', () => {
  it('fits the 155-character limit of the CMS field', () => {
    expect(DEFAULT_DESCRIPTION.length).toBeLessThanOrEqual(155)
  })
})

describe('structured data for each page type', () => {
  it('describes an integration or agent as software made by NeuronCx', () => {
    expect(
      softwareApplication({
        siteUrl: SITE,
        path: '/integrations/docpulse',
        name: 'DocPulse integration',
        description: ' Book, cancel and reschedule. ',
        image: '/media/docpulse.png',
      }),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'DocPulse integration',
      url: `${SITE}/integrations/docpulse`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description: 'Book, cancel and reschedule.',
      image: `${SITE}/media/docpulse.png`,
      publisher: { '@id': `${SITE}/#organization` },
    })
    expect(softwareApplication({ siteUrl: '', path: '/x', name: 'X' })).toBeNull()
    expect(softwareApplication({ siteUrl: SITE, path: '/x', name: ' ' })).toBeNull()
  })

  it('describes a post as a blog post, with authors or else NeuronCx', () => {
    const post = blogPosting({
      siteUrl: SITE,
      path: '/posts/four-flows',
      headline: 'Four WhatsApp flows',
      datePublished: '2026-10-01T00:00:00.000Z',
      dateModified: '2026-10-05T00:00:00.000Z',
      authors: ['Asha Rao', null, ' '],
    })!
    expect(post).toMatchObject({
      '@type': 'BlogPosting',
      headline: 'Four WhatsApp flows',
      url: `${SITE}/posts/four-flows`,
      mainEntityOfPage: `${SITE}/posts/four-flows`,
      datePublished: '2026-10-01T00:00:00.000Z',
      dateModified: '2026-10-05T00:00:00.000Z',
      author: [{ '@type': 'Person', name: 'Asha Rao' }],
      publisher: { '@id': `${SITE}/#organization` },
    })
    expect(blogPosting({ siteUrl: SITE, path: '/posts/x', headline: 'X' })?.author).toEqual({
      '@id': `${SITE}/#organization`,
    })
    expect(blogPosting({ siteUrl: SITE, path: '/posts/x', headline: '' })).toBeNull()
  })

  it('names the company in full as publisher, and as author when the post names no person', () => {
    const company = {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'NeuronCx',
      url: `${SITE}/`,
      logo: `${SITE}/ncx-logo.png`,
    }
    const post = blogPosting({
      siteUrl: SITE,
      path: '/posts/x',
      headline: 'X',
      image: `${SITE}/og?title=X`,
      organization: { name: 'NeuronCx', logo: '/ncx-logo.png' },
    })!
    expect(post.author).toEqual(company)
    expect(post.publisher).toEqual(company)
    expect(post.image).toBe(`${SITE}/og?title=X`)
    const byPerson = blogPosting({ siteUrl: SITE, path: '/posts/x', headline: 'X', authors: ['Asha Rao'], organization: { name: 'NeuronCx' } })!
    expect(byPerson.author).toEqual([{ '@type': 'Person', name: 'Asha Rao' }])
    expect(byPerson.publisher).toMatchObject({ '@type': 'Organization', name: 'NeuronCx' })
  })
})

describe('a post page', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', SITE)
    replies['/api/posts'] = {
      docs: [
        {
          id: 'p1',
          slug: 'four-flows',
          title: 'Four WhatsApp flows | NeuronCX',
          publishedAt: '2026-10-01T00:00:00.000Z',
          updatedAt: '2026-10-05T00:00:00.000Z',
          content: { root: { type: 'root', children: [] } },
          meta: { description: 'Four flows for clinics.' },
        },
      ],
    }
  })

  it('shows Home, Blog, post breadcrumbs, and describes the post with its share card as image and the company named', async () => {
    const { default: PostPage } = await import('@/app/(frontend)/posts/[slug]/page')
    const { renderToReadableStream } = await import('react-dom/server')
    const React = (await import('react')).default
    const stream = await renderToReadableStream(
      React.createElement(React.Fragment, null, await PostPage({ params: Promise.resolve({ slug: 'four-flows' }) })),
    )
    await stream.allReady
    const html = (await new Response(stream).text()).replace(/<!-- -->/g, '')
    expect(html).toContain('aria-label="Breadcrumb"')
    expect(html).toContain('href="/posts"')
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
    const posting = ld.find((d) => d['@type'] === 'BlogPosting')
    expect(posting.image).toBe(`${SITE}/og?title=Four%20WhatsApp%20flows`)
    expect(posting.author).toMatchObject({ '@type': 'Organization', name: 'NeuronCx' })
    const trail = ld.find((d) => d['@type'] === 'BreadcrumbList')
    expect(trail.itemListElement.map((i: { name: string }) => i.name)).toEqual(['Home', 'Blog', 'Four WhatsApp flows'])
    // Imports and renders a whole page cold: about 1.5s alone, over the 5s
    // default when the full suite runs in parallel.
  }, 20_000)
})
