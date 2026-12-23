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
vi.mock('@/components/lazyClient', () => ({ LivePreviewListener: () => null }))
vi.mock('@/components/PayloadRedirects', () => ({ PayloadRedirects: () => null }))

import PostPage from '@/app/(frontend)/posts/[slug]/page'

/** The article page: the compact header, the product link and related articles. */

const body = { root: { type: 'root', children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', text: 'Hello.', version: 1 }] }] } }
const topic = { id: 't1', title: 'Omnichannel CX', slug: 'omnichannel-cx', productPagePath: '/omnichannel-cx' }
const article = (extra: Record<string, unknown> = {}) => ({
  id: 'me',
  slug: 'me',
  title: 'Four flows for clinics',
  publishedAt: '2026-09-17T05:39:19Z',
  content: body,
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

describe('an article with no hero image', () => {
  it('has the compact header: topic link, title and date without a label, and no dark hero', async () => {
    getBySlug.mockResolvedValue(article({ categories: [topic] }))
    const html = await render()
    expect(html).toContain('class="ncx-article-head ncx-container"')
    expect(html).toContain('<a class="ah-topic" href="/posts/topic/omnichannel-cx">Omnichannel CX</a>')
    expect(html).toContain('<h1>Four flows for clinics</h1>')
    expect(html).toContain('>17 Sept 2026</time>')
    expect(html).not.toContain('Date Published')
    expect(html).not.toContain('min-h-[80vh]')
  })

  it('links to the topic product page, and leaves it out with no topic or path', async () => {
    getBySlug.mockResolvedValue(article({ categories: [topic] }))
    expect(await render()).toContain('<a class="ncx-article-explore" href="/omnichannel-cx">Explore Omnichannel CX</a>')
    getBySlug.mockResolvedValue(article({ categories: [{ ...topic, productPagePath: null }] }))
    expect(await render()).not.toContain('ncx-article-explore" href')
    getBySlug.mockResolvedValue(article())
    const bare = await render()
    expect(bare).not.toContain('class="ah-topic"')
    expect(bare).not.toContain('ncx-article-explore" href')
  })

  it('shows related articles when there are some, and nothing when there are none', async () => {
    getBySlug.mockResolvedValue(article({ categories: [topic] }))
    expect(await render()).not.toContain('<h2>Related articles</h2>')
    getMany.mockResolvedValue([{ id: 'a', slug: 'a', title: 'Another', publishedAt: '2026-09-18T00:00:00Z', meta: {} }])
    const html = await render()
    expect(html).toContain('<h2>Related articles</h2>')
    expect(html).toContain('<h3 class="ac-title">Another</h3>')
  })

  it('reads the post with the posts tag, so a topic edit refreshes it', async () => {
    getBySlug.mockResolvedValue(article())
    await render()
    expect(getBySlug.mock.calls[0][2].tags).toEqual(['cms', 'posts', 'post-me'])
  })
})

describe('an article with a hero image', () => {
  it('keeps the full hero', async () => {
    getBySlug.mockResolvedValue(article({ heroImage: { id: 'm1', url: '/m.jpg', width: 1200, height: 800, alt: '' } }))
    const html = await render()
    expect(html).toContain('min-h-[80vh]')
    expect(html).not.toContain('class="ncx-article-head')
  })
})
