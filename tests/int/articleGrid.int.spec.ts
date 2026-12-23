import React from 'react'
import { renderToReadableStream } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getMany } = vi.hoisted(() => ({ getMany: vi.fn() }))
vi.mock('@/utilities/cms', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utilities/cms')>()),
  getMany,
}))

import { ArticleGridBlock } from '@/blocks/ArticleGrid/Component'
import { gridArticles, relatedArticles } from '@/utilities/articles'

/** The Article grid block and the related articles under a post. */

const post = (id: string) => ({ id, slug: id, title: `Post ${id}`, publishedAt: '2026-09-17T05:39:19Z', meta: {} })
const toHtml = async (node: React.ReactNode) => {
  const stream = await renderToReadableStream(React.createElement(React.Fragment, null, node))
  await stream.allReady
  return (await new Response(stream).text()).replace(/<!-- -->/g, '')
}
const lastQuery = () => getMany.mock.calls.at(-1)?.[1]

beforeEach(() => getMany.mockReset())

describe('the Article grid modes', () => {
  it('asks for published posts, newest first, at most 3', async () => {
    getMany.mockResolvedValue([])
    await gridArticles({ populateBy: 'latest', limit: 9 })
    expect(lastQuery()).toMatchObject({
      'where[_status][equals]': 'published',
      sort: '-publishedAt',
      limit: 3,
      depth: 1,
    })
    expect(getMany.mock.calls.at(-1)?.[2]).toEqual({ tags: ['cms', 'posts'] })
  })

  it('filters by topic or by industry', async () => {
    getMany.mockResolvedValue([])
    await gridArticles({ populateBy: 'topic', topic: { id: 't1' }, limit: 2 })
    expect(lastQuery()).toMatchObject({ 'where[categories][in]': 't1', limit: 2 })
    await gridArticles({ populateBy: 'industry', industry: 'healthcare' })
    expect(lastQuery()).toMatchObject({ 'where[industry][equals]': 'healthcare' })
  })

  it('keeps the editor order for hand-picked posts, published ones only', async () => {
    getMany.mockResolvedValue([post('b'), post('a')])
    const out = await gridArticles({ populateBy: 'selection', selectedPosts: [{ id: 'a' }, 'b', 'c'] })
    expect(lastQuery()).toMatchObject({ 'where[id][in]': 'a,b,c', 'where[_status][equals]': 'published' })
    expect(out.map((p) => p.id)).toEqual(['a', 'b'])
  })

  it('draws nothing at all with no articles: no heading, no link', async () => {
    getMany.mockResolvedValue([])
    const html = await toHtml(
      await ArticleGridBlock({ blockType: 'articleGrid', heading: 'Related articles', populateBy: 'topic', topic: 't1' } as any),
    )
    expect(html).toBe('')
  })

  it('draws the heading, the All articles link and the cards with h3 titles', async () => {
    getMany.mockResolvedValue([post('a')])
    const html = await toHtml(
      await ArticleGridBlock({ blockType: 'articleGrid', heading: 'Related articles', showAllLink: true } as any),
    )
    expect(html).toContain('<h2>Related articles</h2><a class="ar-all" href="/posts">All articles</a>')
    expect(html).toContain('<h3 class="ac-title">Post a</h3>')
    const noLink = await toHtml(await ArticleGridBlock({ blockType: 'articleGrid', showAllLink: false } as any))
    expect(noLink).not.toContain('All articles</a>')
  })
})

describe('related articles under a post', () => {
  it('uses only the hand-picked ones when there are any', async () => {
    getMany.mockResolvedValue([post('x')])
    const out = await relatedArticles({ id: 'me', relatedPosts: ['x', 'me'], categories: ['t1'], industry: 'healthcare' } as any)
    expect(out.map((p) => p.id)).toEqual(['x'])
    expect(getMany).toHaveBeenCalledTimes(1)
  })

  it('fills from the same topic, then the same industry, without itself or repeats', async () => {
    getMany
      .mockResolvedValueOnce([post('me'), post('a')])
      .mockResolvedValueOnce([post('a'), post('b'), post('c'), post('d')])
    const out = await relatedArticles({ id: 'me', categories: [{ id: 't1' }], industry: 'healthcare' } as any)
    expect(out.map((p) => p.id)).toEqual(['a', 'b', 'c'])
    expect(getMany.mock.calls[0][1]).toMatchObject({ 'where[categories][in]': 't1' })
    expect(getMany.mock.calls[1][1]).toMatchObject({ 'where[industry][equals]': 'healthcare' })
  })

  it('never pads with unrelated articles', async () => {
    getMany.mockResolvedValue([])
    expect(await relatedArticles({ id: 'me', categories: [{ id: 't1' }] } as any)).toEqual([])
    expect(await relatedArticles({ id: 'me' } as any)).toEqual([])
  })
})
