import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { mergeCardDesign } from '@/components/cards/defaults'
import { categoriesOf, filterItems, monogramOf } from '@/components/cards/designs/DirectoryLogoCards'
import { CardDesign } from '@/components/cards/registry'
import type { CardItem } from '@/components/cards/types'

/** Directory with filters, Card style Logo cards: the home page Integrations section. */

const items: CardItem[] = [
  { id: '1', title: 'DocPulse', text: 'Bookings on WhatsApp.', badge: 'EMR', initial: 'D', href: '/integrations/docpulse' },
  { id: '2', title: 'Exotel', text: 'Calls on the record.', badge: 'Telephony', initial: 'E' },
  { id: '3', title: 'Eka Care', text: 'Visits on the record.', badge: 'EMR', initial: 'E', logo: { src: '/logo.png', alt: 'Eka Care' } },
]
const render = (directory: { style: 'stories' | 'logoCards'; filters: boolean; search: boolean }) =>
  renderToStaticMarkup(React.createElement(CardDesign, { design: 'directory', items, directory }))

describe('the settings', () => {
  it('default to story cards with filters and no search, as before', () => {
    expect(mergeCardDesign({ design: 'directory' }).directory).toEqual({ style: 'stories', filters: true, search: false })
  })

  it('allow search only with logo cards', () => {
    expect(mergeCardDesign({ directoryStyle: 'logoCards', directoryFilters: false, directorySearch: true }).directory).toEqual({
      style: 'logoCards',
      filters: false,
      search: true,
    })
    expect(mergeCardDesign({ directoryStyle: 'stories', directorySearch: true }).directory.search).toBe(false)
  })
})

describe('logo cards', () => {
  const html = render({ style: 'logoCards', filters: true, search: true })

  it('draw a category filter for each category, with counts, and a search', () => {
    expect(html).toContain('role="group" aria-label="Filter by category"')
    expect(html).toMatch(/aria-pressed="true">All<span class="dlc-n">3<\/span>/)
    expect(html).toMatch(/>EMR<span class="dlc-n">2<\/span>/)
    expect(html).toMatch(/>Telephony<span class="dlc-n">1<\/span>/)
    expect(html).toContain('type="search"')
  })

  it('show the logo, else a monogram, the category, name, line, and a link only with a page', () => {
    expect(html).toContain('alt="Eka Care"')
    expect(html).toMatch(/class="dlc-logo dlc-mono tint-0" aria-hidden="true">D<\/span>/)
    expect(html).toContain('<a class="dlc-card is-link" href="/integrations/docpulse">')
    expect(html).toContain('<div class="dlc-card">')
    expect(html.match(/See how it works/g)).toHaveLength(1)
  })

  it('leave the bar out when filters and search are off', () => {
    const plain = render({ style: 'logoCards', filters: false, search: false })
    expect(plain).not.toContain('<div class="dlc-bar">')
    expect(plain).toContain('<ul class="dlc-grid">')
  })

  it('filter by category and search', () => {
    expect(categoriesOf(items)).toEqual([{ name: 'EMR', count: 2 }, { name: 'Telephony', count: 1 }])
    expect(filterItems(items, 'EMR', '').map((i) => i.id)).toEqual(['1', '3'])
    expect(filterItems(items, null, 'calls').map((i) => i.id)).toEqual(['2'])
    expect(filterItems(items, 'EMR', 'calls')).toEqual([])
    expect(monogramOf('Tata Smartflo')).toBe('TS')
  })
})

describe('story cards', () => {
  it('stay as they were, and drop their filters when turned off', () => {
    expect(render({ style: 'stories', filters: true, search: false })).toContain('class="ncx-dir__pills"')
    expect(render({ style: 'stories', filters: false, search: false })).not.toContain('class="ncx-dir__pills"')
  })
})
