import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ArticleCards, articleDate, spansFor, type ArticleCardPost } from '@/components/ArticleCards'

/** The shared article card list. */

const posts = (n: number): ArticleCardPost[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, slug: `post-${i}`, title: `Post ${i}`, publishedAt: '2026-09-17T05:39:19Z', meta: {} }))

/** Desktop: 6 columns, third = 2, half = 3, full = 6. Tablet: 2 columns, half = 1, full = 2. */
const rowsFill = (count: number) => {
  const spans = spansFor(count)
  const d = { third: 2, half: 3, full: 6 } as const
  const t = { half: 1, full: 2 } as const
  const desktop = spans.reduce((sum, s) => sum + d[s.desktop], 0)
  const tablet = spans.reduce((sum, s) => sum + t[s.tablet], 0)
  return desktop % 6 === 0 && tablet % 2 === 0
}

describe('the card grid', () => {
  it('leaves no empty cell for any count from 1 to 12, on desktop or tablet', () => {
    for (let n = 1; n <= 12; n++) expect(rowsFill(n), `${n} cards`).toBe(true)
  })

  it('stretches an incomplete last row: one card takes it all, two share it', () => {
    expect(spansFor(1).map((s) => s.desktop)).toEqual(['full'])
    expect(spansFor(2).map((s) => s.desktop)).toEqual(['half', 'half'])
    expect(spansFor(4).map((s) => s.desktop)).toEqual(['third', 'third', 'third', 'full'])
    expect(spansFor(7).map((s) => s.desktop).slice(-1)).toEqual(['full'])
    expect(spansFor(3).map((s) => s.tablet)).toEqual(['half', 'half', 'full'])
  })
})

describe('a card', () => {
  it('is one link, with the heading level asked for, and no image placeholder', () => {
    const html = renderToStaticMarkup(React.createElement(ArticleCards, { posts: posts(1), headingLevel: 'h3' }))
    expect(html.match(/<a /g)).toHaveLength(1)
    expect(html).toContain('<h3 class="ac-title">Post 0</h3>')
    expect(html).not.toMatch(/<img|No image/)
    expect(html).toContain('<span class="ac-date">17 Sept 2026</span>')
    expect(html).not.toContain('class="ac-topic"')
  })

  it('draws nothing with no posts', () => {
    expect(renderToStaticMarkup(React.createElement(ArticleCards, { posts: [] }))).toBe('')
  })

  it('formats dates as 17 Sept 2026, in India', () => {
    expect(articleDate('2026-09-16T20:00:00Z')).toBe('17 Sept 2026')
    expect(articleDate(null)).toBeNull()
  })
})
