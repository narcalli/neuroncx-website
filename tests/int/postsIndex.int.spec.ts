import React from 'react'
import { renderToReadableStream } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getPaginated } = vi.hoisted(() => ({
  getPaginated: vi.fn(),
}))

vi.mock('@/utilities/cms', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/utilities/cms')>()
  return {
    ...actual,
    getPaginated,
    // The topic row: none in these tests.
    getMany: async () => [],
  }
})

vi.mock('@/utilities/siteSettings', () => ({
  getSiteSettings: async () => ({ siteName: 'NeuronCx', titleSuffix: '' }),
  siteFileUrl: () => null,
}))

import PostsIndexPage, { generateMetadata } from '@/app/(frontend)/posts/page'
import { redirects } from '../../redirects'

const toHtml = async (node: React.ReactNode): Promise<string> => {
  const stream = await renderToReadableStream(React.createElement(React.Fragment, null, node))
  await stream.allReady
  return (await new Response(stream).text()).replace(/<!-- -->/g, '')
}

describe('the /posts index page', () => {
  beforeEach(() => {
    getPaginated.mockReset()
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://neuroncx.in')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('lists published posts sorted by -publishedAt in the shared cards, each with its topic, date and meta description', async () => {
    getPaginated.mockResolvedValue({
      docs: [
        {
          id: 'p1',
          slug: 'four-essential-whatsapp-flows-for-healthcare',
          title: 'Four Essential Whatsapp Flows for Healthcare Establishments',
          publishedAt: '2026-09-17T05:39:19.418Z',
          categories: [{ id: 't1', title: 'Omnichannel CX', slug: 'omnichannel-cx' }],
          meta: { description: 'Four flows a clinic can run on WhatsApp.' },
        },
        {
          id: 'p2',
          slug: 'can-whatsapp-flow-api-form-compare-with-native-apps-experience',
          title: 'Whatsapp Flows vs Native App Carts',
          publishedAt: '2026-09-17T05:43:50.422Z',
          meta: {},
        },
      ],
      page: 1,
      totalDocs: 2,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    })

    const html = await toHtml(await PostsIndexPage())
    expect(getPaginated).toHaveBeenCalledWith(
      'posts',
      expect.objectContaining({
        depth: 1,
        limit: 12,
        page: 1,
        sort: '-publishedAt',
        'where[_status][equals]': 'published',
      }),
      expect.objectContaining({ tags: ['cms', 'posts'] }),
    )
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(html).toContain('<h1>Articles and guides</h1>')
    expect(html).toContain('aria-label="Breadcrumb"')
    expect(html).toContain('href="/posts/four-essential-whatsapp-flows-for-healthcare"')
    expect(html).toContain('<h2 class="ac-title">Four Essential Whatsapp Flows for Healthcare Establishments</h2>')
    expect(html).toContain('<span class="ac-topic">Omnichannel CX</span><span class="ac-date">17 Sept 2026</span>')
    expect(html).toContain('<p class="ac-desc">Four flows a clinic can run on WhatsApp.</p>')
    // No topic and no description: the card still draws, without them.
    expect(html).toContain('<h2 class="ac-title">Whatsapp Flows vs Native App Carts</h2></div></a>')
    expect(html).not.toContain('No image')
  })

  it('builds metadata through generateMeta with canonical /posts', async () => {
    const meta = await generateMetadata()
    expect(meta.title).toBe('Articles on CRM, CX and AI Agents | NeuronCx')
    expect(meta.alternates?.canonical).toBe('https://neuroncx.in/posts')
  })

  it('redirects /blog permanently to /posts in redirects.ts', async () => {
    const list = await redirects!()
    expect(list).toContainEqual({
      source: '/blog',
      destination: '/posts',
      permanent: true,
    })
  })
})
