import React from 'react'
import { renderToReadableStream } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getBySlug, getMany, getPaginated, notFound, redirect } = vi.hoisted(() => ({
  getBySlug: vi.fn(),
  getMany: vi.fn(),
  getPaginated: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error('NOT_FOUND')
  }),
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`)
  }),
}))
vi.mock('@/utilities/cms', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utilities/cms')>()),
  getBySlug,
  getMany,
  getPaginated,
  notFoundUnlessCmsDown: notFound,
}))
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  permanentRedirect: redirect,
}))
vi.mock('@/utilities/siteSettings', () => ({
  getSiteSettings: async () => ({ siteName: 'NeuronCx', titleSuffix: '' }),
  siteFileUrl: () => null,
}))

import TopicPage, { generateMetadata as topicMeta } from '@/app/(frontend)/posts/topic/[slug]/page'
import TopicPageN from '@/app/(frontend)/posts/topic/[slug]/page/[pageNumber]/page'
import PostsIndexPage, { generateMetadata as postsMeta } from '@/app/(frontend)/posts/page'
import { countTopics, indexableTopics } from '@/utilities/topics'

/** Topic pages, the topic row, and the /posts wording. */

const bot = { id: 't1', title: 'Bot Swarm', slug: 'bot-swarm', description: null, createdAt: '', updatedAt: '' }
const crm = { id: 't2', title: 'CRM', slug: 'crm', description: 'How teams run CRM.', createdAt: '', updatedAt: '' }
const posts = (n: number) => ({
  docs: Array.from({ length: Math.min(n, 12) }, (_, i) => ({ id: `p${i}`, slug: `p${i}`, title: `Post ${i}`, meta: {} })),
  totalDocs: n,
  totalPages: Math.max(1, Math.ceil(n / 12)),
  page: 1,
})
const toHtml = async (node: React.ReactNode) => {
  const stream = await renderToReadableStream(React.createElement(React.Fragment, null, node))
  await stream.allReady
  return (await new Response(stream).text()).replace(/<!-- -->/g, '')
}
const params = (slug: string, pageNumber?: string) => ({ params: Promise.resolve({ slug, pageNumber: pageNumber as string }) })

/** The topic row's data: topics, then published posts with their topic only. */
const topicRow = (counts: Record<string, number>) =>
  getMany.mockImplementation(async (collection: string) =>
    collection === 'categories'
      ? [bot, crm]
      : Object.entries(counts).flatMap(([id, n]) => Array.from({ length: n }, () => ({ categories: [id] }))),
  )

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://neuroncx.ai')
  for (const m of [getBySlug, getMany, getPaginated, notFound, redirect]) m.mockClear()
  getBySlug.mockResolvedValue(bot)
  topicRow({ t1: 3 })
})
afterEach(() => vi.unstubAllEnvs())

describe('a topic page', () => {
  it('lists the topic, with its heading, intro, breadcrumbs and the topic row', async () => {
    getPaginated.mockResolvedValue(posts(3))
    const html = await toHtml(await TopicPage(params('bot-swarm')))
    expect(getPaginated.mock.calls[0][1]).toMatchObject({ 'where[categories][in]': 't1', sort: '-publishedAt' })
    expect(html).toContain('<h1>Bot Swarm articles</h1>')
    expect(html).toContain('<p class="lede">Articles on Bot Swarm from NeuronCx.</p>')
    expect(html).toMatch(/aria-label="Breadcrumb".*>Home<.*>Blog<.*Bot Swarm/s)
    expect(html).toContain('aria-label="Filter articles by topic"')
    expect(html).toContain('<a aria-current="page" href="/posts/topic/bot-swarm">Bot Swarm</a>')
    expect(html).toContain('<a href="/posts">All</a>')
    expect(html).toContain('<h2 class="ac-title">Post 0</h2>')
  })

  it('uses the topic description as the intro and description when there is one', async () => {
    getBySlug.mockResolvedValue(crm)
    getPaginated.mockResolvedValue(posts(4))
    expect(await toHtml(await TopicPage(params('crm')))).toContain('<p class="lede">How teams run CRM.</p>')
    expect((await topicMeta(params('crm'))).description).toBe('How teams run CRM.')
  })

  it('is indexable and self-canonical with 3 or more articles', async () => {
    getPaginated.mockResolvedValue(posts(3))
    const meta = await topicMeta(params('bot-swarm'))
    expect(meta.title).toBe('Bot Swarm Articles | NeuronCx')
    expect(meta.alternates?.canonical).toBe('https://neuroncx.ai/posts/topic/bot-swarm')
    expect(meta.robots).toBeUndefined()
  })

  it('is noindex, follow with fewer than 3', async () => {
    getPaginated.mockResolvedValue(posts(2))
    expect((await topicMeta(params('bot-swarm'))).robots).toEqual({ index: false, follow: true })
  })

  it('is not found for an unknown topic, one with no articles, or a page past the last', async () => {
    getBySlug.mockResolvedValue(null)
    await expect(TopicPage(params('nope'))).rejects.toThrow('NOT_FOUND')
    getBySlug.mockResolvedValue(bot)
    getPaginated.mockResolvedValue({ docs: [], totalDocs: 0, totalPages: 0, page: 1 })
    await expect(TopicPage(params('bot-swarm'))).rejects.toThrow('NOT_FOUND')
    getPaginated.mockResolvedValue({ ...posts(3), docs: [], page: 2 })
    await expect(TopicPageN(params('bot-swarm', '2'))).rejects.toThrow('NOT_FOUND')
    await expect(TopicPageN(params('bot-swarm', 'x'))).rejects.toThrow('NOT_FOUND')
  })

  it("leaves a not-found topic page the not-found page's own metadata", async () => {
    getPaginated.mockResolvedValue({ docs: [], totalDocs: 0, totalPages: 0, page: 1 })
    expect(await topicMeta(params('bot-swarm'))).toEqual({})
  })

  it('sends page 1 to the topic page itself', async () => {
    getPaginated.mockResolvedValue(posts(3))
    await expect(TopicPageN(params('bot-swarm', '1'))).rejects.toThrow('REDIRECT /posts/topic/bot-swarm')
  })
})

describe('/posts', () => {
  it('keeps its heading, with the new intro and the topic row, All marked current', async () => {
    getPaginated.mockResolvedValue(posts(2))
    topicRow({ t1: 1 })
    const html = await toHtml(await PostsIndexPage())
    expect(html).toContain('<h1>Articles and guides</h1>')
    expect(html).toContain(
      '<p class="lede">Articles on CRM, omnichannel CX, AI agents, agentic workflows and episodic engagements.</p>',
    )
    expect(html).toContain('<a aria-current="page" href="/posts">All</a>')
    expect(html).toContain('<a href="/posts/topic/bot-swarm">Bot Swarm</a>')
    // CRM has no published article, so it is not in the row.
    expect(html).not.toContain('/posts/topic/crm')
  })

  it('has its new search title and description', async () => {
    const meta = await postsMeta()
    expect(meta.title).toBe('Articles on CRM, CX and AI Agents | NeuronCx')
    expect(meta.description).toBe(
      'Articles on CRM, omnichannel CX, AI agents, agentic workflows and episodic engagements, with topics to help you find what applies to your team and industry.',
    )
  })
})

describe('which topic pages are in the sitemap', () => {
  it('those with 3 or more published articles', () => {
    const counted = countTopics([bot, crm] as any, [
      { categories: ['t1'] },
      { categories: [{ id: 't1' }] } as any,
      { categories: ['t1'] },
      { categories: ['t2'] },
      { categories: [] },
    ])
    expect(counted.map((t) => t.count)).toEqual([3, 1])
    expect(indexableTopics(counted).map((t) => t.slug)).toEqual(['bot-swarm'])
  })
})
