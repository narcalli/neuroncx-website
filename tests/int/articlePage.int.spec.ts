import React from 'react'
import { renderToReadableStream } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getBySlug, getMany } = vi.hoisted(() => ({ getBySlug: vi.fn(), getMany: vi.fn() }))
vi.mock('@/utilities/cms', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utilities/cms')>()),
  getBySlug,
  getMany,
}))
vi.mock('next/headers', () => ({ draftMode: async () => ({ isEnabled: false }) }))
vi.mock('@/utilities/siteSettings', () => ({
  getSiteSettings: async () => ({ siteName: 'NeuronCx', titleSuffix: '' }),
  siteFileUrl: () => null,
}))
vi.mock('@/components/lazyClient', () => ({
  LivePreviewListener: () => null,
  ExpandingCardCtaBlock: (p: { headingLine1: string }) => React.createElement('div', { className: 'closing' }, p.headingLine1),
}))
vi.mock('@/components/PayloadRedirects', () => ({ PayloadRedirects: () => null }))

import PostPage from '@/app/(frontend)/posts/[slug]/page'

/** The article page in the customer story layout. */

const text = (t: string, format = 0) => ({ type: 'text', text: t, format, version: 1 })
const para = (...children: object[]) => ({ type: 'paragraph', version: 1, children })
const body = (...nodes: object[]) => ({ root: { type: 'root', children: nodes } })
const topic = { id: 't1', title: 'Agentic Workflows', slug: 'agentic-workflows', productPagePath: '/harness-for-agentic-workflows' }
const article = (extra: Record<string, unknown> = {}) => ({
  id: 'me',
  slug: 'me',
  title: 'Turning needs into appointments',
  publishedAt: '2026-12-24T05:39:19Z',
  content: body(para(text('Hello there.'))),
  meta: {},
  ...extra,
})
const toHtml = async (node: React.ReactNode) => {
  const stream = await renderToReadableStream(React.createElement(React.Fragment, null, node))
  await stream.allReady
  return (await new Response(stream).text()).replace(/<!-- -->/g, '')
}
const render = async () => toHtml(await PostPage({ params: Promise.resolve({ slug: 'me' }) }))

beforeEach(() => {
  getBySlug.mockReset()
  getMany.mockReset()
  getMany.mockResolvedValue([])
})

describe('the article header', () => {
  it('shows the topic, title, date and reading time in the band, with no cover when there is none', async () => {
    getBySlug.mockResolvedValue(article({ categories: [topic] }))
    const html = await render()
    expect(html).toContain('class="ncx-article-head"')
    expect(html).toContain('<a class="ah-topic" href="/posts/topic/agentic-workflows">Agentic Workflows</a>')
    expect(html).toContain('<h1>Turning needs into appointments</h1>')
    expect(html).toMatch(/<time dateTime="2026-12-24T05:39:19Z">24 Dec 2026<\/time>.*1 min read/s)
    expect(html).not.toContain('class="ah-cover"')
    expect(html).not.toContain('Date Published')
  })

  it('puts the cover image wide above the title', async () => {
    getBySlug.mockResolvedValue(
      article({ heroImage: { id: 'm1', url: 'https://cdn.test/cover.webp', width: 1600, height: 900, alt: 'A cover', mimeType: 'image/webp' } }),
    )
    const html = await render()
    expect(html).toMatch(/class="ah-main has-cover"><figure class="ah-cover"><img alt="A cover"[^>]*>.*<h1>/s)
    expect(html).not.toContain('min-h-[80vh]')
  })

  it('uses its own intro, else the SEO description', async () => {
    getBySlug.mockResolvedValue(article({ intro: 'Our own intro.', meta: { description: 'The SEO line.' } }))
    expect(await render()).toContain('<p class="ah-intro">Our own intro.</p>')
    getBySlug.mockResolvedValue(article({ meta: { description: 'The SEO line.' } }))
    expect(await render()).toContain('<p class="ah-intro">The SEO line.</p>')
    getBySlug.mockResolvedValue(article())
    expect(await render()).not.toContain('class="ah-intro"')
  })

  it('shows up to 3 key figures, and none when they are empty', async () => {
    getBySlug.mockResolvedValue(
      article({ keyFigures: [{ value: '93%', label: 'Calls answered' }, { value: '4', label: 'Kinds of action' }, { value: '', label: 'Skipped' }] }),
    )
    const html = await render()
    expect(html.match(/<div class="ah-value">/g)).toHaveLength(2)
    expect(html).toContain('<div class="ah-value">93%</div><p>Calls answered</p>')
    getBySlug.mockResolvedValue(article())
    expect(await render()).not.toContain('class="ah-figures"')
  })
})

describe('the article body', () => {
  it('drops empty paragraphs and lists bold lines as sections beside the text', async () => {
    getBySlug.mockResolvedValue(
      article({
        content: body(
          para(),
          para(text('Intro text.')),
          para(text('What can AI do without asking?', 1)),
          para(text('Some text.')),
          para(text('Where it matters most', 1)),
          para(text('More text.')),
        ),
      }),
    )
    const html = await render()
    expect(html).toContain('aria-label="On this page"')
    expect(html).toMatch(/<h2[^>]*id="what-can-ai-do-without-asking"[^>]*>What can AI do without asking\?<\/h2>/)
    expect(html).toContain('href="#where-it-matters-most"')
    expect(html).not.toMatch(/class="art-text[^"]*"><p[^>]*><\/p>/)
  })

  it('has no contents list with fewer than two sections', async () => {
    getBySlug.mockResolvedValue(article())
    const html = await render()
    expect(html).not.toContain('aria-label="On this page"')
    expect(html).toContain('art-grid ncx-container is-single')
  })
})

describe('after the text', () => {
  it('links the topic product page in a card, and leaves it out with no path', async () => {
    getBySlug.mockResolvedValue(article({ categories: [topic] }))
    const html = await render()
    expect(html).toContain('<a class="art-card" href="/harness-for-agentic-workflows">')
    expect(html).toContain('<b>Agentic Workflows</b>')
    getBySlug.mockResolvedValue(article({ categories: [{ ...topic, productPagePath: null }] }))
    expect(await render()).not.toContain('class="art-card"')
  })

  it('shows related articles when there are some, then the closing band', async () => {
    getBySlug.mockResolvedValue(article({ categories: [topic] }))
    getMany.mockResolvedValue([{ id: 'a', slug: 'a', title: 'Another', publishedAt: '2026-12-20T00:00:00Z', meta: {} }])
    const html = await render()
    expect(html).toMatch(/<h2>Related articles<\/h2>.*<h3 class="ac-title">Another<\/h3>.*class="closing">See how this would work/s)
  })

  it('reads the post with the posts tag, so a topic edit refreshes it', async () => {
    getBySlug.mockResolvedValue(article())
    await render()
    expect(getBySlug.mock.calls[0][2].tags).toEqual(['cms', 'posts', 'post-me'])
  })
})
