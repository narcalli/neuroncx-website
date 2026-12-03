import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

// The gallery is the block's only client code and reaches it through
// next/dynamic. These tests are about the server HTML, so it stands in as a
// marker: its presence says the gallery was shipped, and the table inside
// it is the real server-rendered markup either way.
vi.mock('@/components/lazyClient', () => ({
  ComparisonTableGallery: ({ children }: { children: React.ReactNode }) =>
    React.createElement('div', { 'data-gallery': 'true' }, children),
}))

import { ComparisonTableBlock } from '@/blocks/ComparisonTable/Component'
import type { ComparisonTableBlock as Props } from '@/payload-types'

/** Comparison table on the page: a real table, a highlighted column, sideways scroll on phones. */

const block: Props = {
  blockType: 'comparisonTable',
  eyebrow: 'How it compares',
  heading: 'NeuronCx and the systems you might use instead',
  intro: 'What each kind of system typically covers.',
  columns: [
    { id: 'c1', label: 'NeuronCx', highlight: true },
    { id: 'c2', label: 'A classic CRM', highlight: false },
    { id: 'c3', label: 'A chatbot tool', highlight: false },
  ],
  rows: [
    { id: 'r1', label: 'Customer record', cells: [{ text: 'One record per person' }, { text: 'Contacts and deals' }, { text: 'Chat history only' }] },
    { id: 'r2', label: 'Follow-up', cells: [{ text: 'Agents carry the job to the end' }, { text: 'Tasks for your team' }] },
  ],
  footnote: 'Typical setups, not named products.',
}
const html = renderToStaticMarkup(React.createElement(ComparisonTableBlock, block))

describe('the table', () => {
  it('is a real table with a caption from the heading', () => {
    expect(html).toContain('<table><caption class="cmp-caption">NeuronCx and the systems you might use instead</caption>')
    expect(html).toMatch(/\.cmp-caption\{position:absolute;width:1px;height:1px;[^}]*clip:rect\(0 0 0 0\)/)
  })

  it('carries the page h1 when it opens a page with no hero, and an h2 otherwise', () => {
    // h2 by default, through SplitHeading like any other section heading.
    expect(html).toContain('<h2')
    expect(html).not.toContain('<h1')

    const asH1 = renderToStaticMarkup(
      React.createElement(ComparisonTableBlock, { ...block, headingLevel: 'h1' } as Props & { headingLevel: 'h1' }),
    )
    expect(asH1).toContain('<h1>NeuronCx and the systems you might use instead</h1>')
    expect(asH1).not.toContain('<h2')
  })

  it('drops its top padding only when it opens the page', () => {
    // Mid page it keeps the padding that holds it off the section above.
    expect(html).toContain('class="ncx-cmp"')
    const opening = renderToStaticMarkup(
      React.createElement(ComparisonTableBlock, { ...block, headingLevel: 'h1' } as Props & { headingLevel: 'h1' }),
    )
    expect(opening).toContain('class="ncx-cmp opens-page"')
    expect(opening).toMatch(/\.ncx-cmp\.opens-page\{padding-top:clamp\(16px,2vw,24px\)\}/)
  })

  it('styles the h1 exactly like the h2, so the page heading does not render bare', () => {
    // The stylesheet used to name h2 alone; an h1 then came out unstyled.
    expect(html).toMatch(/\.ncx-cmp h2,\.ncx-cmp h1\{font-family:var\(--font-display\)/)
  })

  describe('the button under the intro', () => {
    type TestCta = {
      type?: 'reference' | 'custom'
      reference?: { relationTo?: 'pages' | 'posts'; value?: { slug?: string } | string }
      url?: string
      label?: string
      newTab?: boolean
      appearance?: 'outline' | 'solid'
    }
    const withCta = (cta: TestCta) =>
      renderToStaticMarkup(
        React.createElement(ComparisonTableBlock, {
          ...block,
          cta,
        } as React.ComponentProps<typeof ComparisonTableBlock>),
      )

    it('links an internal reference by its slug, and sits above the table', () => {
      const html2 = withCta({
        type: 'reference',
        reference: { relationTo: 'pages', value: { slug: 'healthcare-comparison' } },
        label: 'See the healthcare comparison',
      })
      expect(html2).toContain('href="/healthcare-comparison"')
      expect(html2).toContain('See the healthcare comparison')
      // Under the intro and above the table. Compare the markup, not the
      // stylesheet, which names every class before any of them is used.
      const intro = html2.indexOf('class="cmp-intro"')
      const button = html2.indexOf('<a class="cmp-cta')
      const table = html2.indexOf('class="cmp-scroll"')
      expect(intro).toBeGreaterThan(-1)
      expect(button).toBeGreaterThan(intro)
      expect(button).toBeLessThan(table)
    })

    it('links a custom address, and opens a new tab only when asked', () => {
      expect(withCta({ type: 'custom', url: '/pricing', label: 'Pricing' })).toContain('href="/pricing"')
      expect(withCta({ type: 'custom', url: '/pricing', label: 'Pricing' })).not.toContain('target="_blank"')
      const tab = withCta({ type: 'custom', url: 'https://example.com', label: 'Out', newTab: true })
      expect(tab).toContain('target="_blank"')
      expect(tab).toContain('rel="noopener noreferrer"')
    })

    it('takes either look, outline by default', () => {
      const outline = withCta({ type: 'custom', url: '/a', label: 'Go' })
      expect(outline).toContain('class="cmp-cta"')
      const solid = withCta({ type: 'custom', url: '/a', label: 'Go', appearance: 'solid' })
      expect(solid).toContain('class="cmp-cta is-solid"')
      expect(solid).toMatch(/\.cmp-cta\.is-solid\{background:var\(--ncx-crimson\)/)
    })

    it('draws nothing when half filled, or when a reference did not resolve', () => {
      // The stylesheet always names the class, so look for the element.
      const drawn = (h: string) => h.includes('class="cmp-cta')
      expect(drawn(html)).toBe(false) // no cta at all
      expect(drawn(withCta({ type: 'custom', url: '/a' }))).toBe(false) // no label
      expect(drawn(withCta({ type: 'custom', label: 'Go' }))).toBe(false) // no target
      expect(drawn(withCta({ type: 'custom', url: '/a', label: '   ' }))).toBe(false) // blank label
      // Below depth 2 a reference comes back as an id, not an object.
      expect(drawn(withCta({ type: 'reference', reference: { relationTo: 'pages', value: 'abc123' }, label: 'Go' }))).toBe(false)
    })
  })

  it('has column headers and row headers', () => {
    expect(html).toContain('<thead><tr><td class="cmp-corner"></td><th scope="col" class="is-lit">NeuronCx</th><th scope="col">A classic CRM</th><th scope="col">A chatbot tool</th></tr></thead>')
    expect(html).toContain('<tr><th scope="row">Customer record</th><td class="is-lit">One record per person</td><td>Contacts and deals</td><td>Chat history only</td></tr>')
  })

  it('keeps one cell per column, leaving a missing one empty', () => {
    expect(html).toContain('<th scope="row">Follow-up</th><td class="is-lit">Agents carry the job to the end</td><td>Tasks for your team</td><td></td></tr>')
  })

  it('colours the highlighted column: navy header with light text, paper cells; other headers ink on white', () => {
    expect(html).toContain('thead th.is-lit{background:var(--ncx-navy);color:var(--ncx-on-navy)')
    expect(html).toContain('td.is-lit{background:var(--ncx-paper)}')
    expect(html).toMatch(/thead th,\.ncx-cmp th\.cmp-corner\{[^}]*color:var\(--ncx-ink\);background:var\(--ncx-white\)\}/)
  })

  it('sticks the header under the site header above 720px, and drops the scroll container so it can', () => {
    // The box must stop being a scroll container at this width: while it is
    // one it is the scrollport the header sticks to, and it never scrolls,
    // so the header would sit partway down the table over the first rows.
    expect(html).toMatch(/@media \(min-width:720px\)\{[^@]*\.cmp-scroll\{overflow-x:visible\}/)
    // top tracks the site bar rather than assuming it is always there: it
    // hides on the way down the page (Header/Component.client.tsx).
    expect(html).toMatch(
      /@media \(min-width:720px\)\{[^@]*thead th,[^{]*\.cmp-corner\{position:sticky;top:var\(--ncx-nav-offset,64px\);z-index:2\}/,
    )
  })

  it('scrolls sideways below 720px in a labelled, focusable region, with row labels pinned', () => {
    expect(html).toContain('<div class="cmp-scroll" role="region" aria-label="NeuronCx and the systems you might use instead: comparison table" tabindex="0">')
    expect(html).toMatch(/@media \(max-width:719\.98px\)\{[^@]*th\[scope="row"\]\{position:sticky;left:0;/)
  })

  it('puts the footnote under the table in the muted colour', () => {
    expect(html).toMatch(/<\/table><\/div><p class="cmp-note">Typical setups, not named products\.<\/p>/)
    expect(html).toMatch(/\.cmp-note\{[^}]*color:var\(--ncx-muted\)/)
  })

  it('leaves the top-left corner empty with no rowHeading, and makes it a real column header once one is set', () => {
    expect(html).toContain('<thead><tr><td class="cmp-corner"></td>')
    const labelled = renderToStaticMarkup(
      React.createElement(ComparisonTableBlock, { ...block, rowHeading: 'Capability' } as Props & { rowHeading: string }),
    )
    expect(labelled).toContain('<thead><tr><th scope="col" class="cmp-corner">Capability</th>')
  })

  it('highlights nothing when no column is highlighted, and draws nothing without columns or rows', () => {
    const plain = renderToStaticMarkup(
      React.createElement(ComparisonTableBlock, { ...block, columns: block.columns.map((c) => ({ ...c, highlight: false })) }),
    )
    expect(plain).not.toContain('class="is-lit"')
    expect(renderToStaticMarkup(React.createElement(ComparisonTableBlock, { ...block, rows: [] }))).toBe('')
  })

  describe('screens in a cell', () => {
    /** A populated media value with the sizes the block asks for. */
    const file = (name: string, sizes: string[] = ['thumbnail', 'large', 'stack1600']) => ({
      url: `https://cms.example.com/api/media/file/${name}.png`,
      alt: `${name} alt`,
      mimeType: 'image/png',
      width: 1600,
      height: 1000,
      sizes: Object.fromEntries(
        sizes.map((s) => [s, { url: `https://cms.example.com/api/media/file/${name}-${s}.png`, width: 300, height: 188 }]),
      ),
    })
    const shot = (name: string, caption?: string, sizes?: string[]) => ({ media: file(name, sizes), caption })

    const withShots = (overrides: object) =>
      renderToStaticMarkup(
        React.createElement(ComparisonTableBlock, { ...block, ...overrides } as React.ComponentProps<typeof ComparisonTableBlock>),
      )

    /** Every thumbnail button's index, in the order the HTML holds them. */
    const order = (html: string) => Array.from(html.matchAll(/data-cmp-shot="(\d+)"/g)).map((m) => Number(m[1]))

    it('numbers the screens in reading order: the row name first, then the cells left to right', () => {
      const html2 = withShots({
        rows: [
          {
            id: 'r1',
            label: 'Customer record',
            labelImages: [shot('queue')],
            cells: [
              { text: 'One record per person', images: [shot('form'), shot('dedupe')] },
              { text: 'Contacts and deals' },
              { text: 'Chat history only', images: [shot('tickets')] },
            ],
          },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'Agents', images: [shot('flow')] }, { text: 'Tasks' }, { text: 'None' }] },
        ],
      })
      // 0 on the row name, 1 and 2 in the first cell, 3 in the third cell,
      // then 4 on the next row. The footer control reopens at 0.
      expect(order(html2)).toEqual([0, 1, 2, 3, 4, 0])
      // The label names the place in the whole set, then the row and column.
      expect(html2).toContain('aria-label="View screen 2 of 5: Customer record, NeuronCx"')
      expect(html2).toContain('aria-label="View screen 4 of 5: Customer record, A chatbot tool"')
      // An image on the row name has no column to name.
      expect(html2).toContain('aria-label="View screen 1 of 5: Customer record"')
    })

    it('draws the thumbnail size in the server HTML, and no large image before the first click', () => {
      const html2 = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form')] }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      expect(html2).toContain('form-thumbnail.png')
      expect(html2).not.toContain('form-stack1600.png')
      expect(html2).not.toContain('form-large.png')
      // A real image with its alt text, not a background.
      expect(html2).toMatch(/<img[^>]+alt="form alt"/)
    })

    it('puts screens in the row name cell, which is the one pinned on a phone', () => {
      const html2 = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', labelImages: [shot('queue')], cells: [{ text: 'One' }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      expect(html2).toMatch(/<th scope="row"><div class="cmp-cell">Customer record<span class="cmp-shots">/)
      expect(html2).toMatch(/@media \(max-width:719\.98px\)\{[^@]*th\[scope="row"\]\{position:sticky;left:0;/)
    })

    it('makes each cell a full height column so the strip falls to the foot of the row', () => {
      const html2 = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form')] }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      // Every body cell is wrapped, not only the ones holding screens, so
      // the cells of a row are all the same height and line up.
      expect(html2).toContain('<td class="is-lit"><div class="cmp-cell">One<span class="cmp-shots">')
      expect(html2).toContain('<td><div class="cmp-cell">Two</div></td>')
      expect(html2).toMatch(/table\[data-has-screens\] tbody th,[^{]*tbody td\{height:1px\}/)
      expect(html2).toMatch(/\.cmp-cell\{display:flex;flex-direction:column;justify-content:center;height:100%\}/)
      expect(html2).toMatch(/\.cmp-shots\{[^}]*margin-top:auto/)
      // The cells still align to the top, which the height trick must not undo.
      expect(html2).toMatch(/\.ncx-cmp th,\.ncx-cmp td\{[^}]*vertical-align:top/)
    })

    it('centers a cell with no screens of its own, without disturbing a strip at the foot of the row', () => {
      const html2 = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form')] }, { text: '-' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      // A short answer, or a bare "-" for nothing to report, used to sit
      // pinned to the top of a row that is tall because of a neighbouring
      // cell's screens. The rule is shared by every .cmp-cell: it has no
      // effect on a cell that has its own .cmp-shots strip, since that
      // child's own margin-top:auto always claims the row's free space
      // before justify-content is ever considered.
      expect(html2).toMatch(/\.cmp-cell\{display:flex;flex-direction:column;justify-content:center;height:100%\}/)
      expect(html2).toContain('<td class="is-placeholder"><div class="cmp-cell">-</div></td>')
    })

    it('centers a lone hyphen horizontally too, leaving a real answer left aligned', () => {
      const html2 = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form')] }, { text: '-' }, { text: 'Not included' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      expect(html2).toMatch(/\.ncx-cmp td\.is-placeholder\{text-align:center\}/)
      expect(html2).toContain('<td class="is-placeholder">')
      // A real answer, even a short one or one that also says there is
      // nothing here, keeps the table's ordinary left alignment: only the
      // bare mark itself is matched, not anything that merely reads short.
      expect(html2).not.toMatch(/is-placeholder[^>]*>(?:(?!<\/td>).)*Not included/)
      expect(html2).toContain('<td><div class="cmp-cell">Not included</div></td>')
    })

    it('leaves a highlighted column highlighted even when its cell is a placeholder', () => {
      const html2 = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: '-', images: [shot('form')] }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      // The highlighted column's own class and the placeholder class are
      // independent: a cell can be both at once.
      expect(html2).toContain('<td class="is-lit is-placeholder">')
    })

    it('wraps nothing when the table has no screens', () => {
      // An image-less table keeps the markup it has always had.
      expect(html).not.toContain('cmp-cell')
      expect(html).toContain('<th scope="row">Customer record</th>')
    })

    it('leaves a cell with no screens empty, and ships no gallery when the table has none', () => {
      // The table at the top of this file has no images at all. The
      // stylesheet names every class before any of them is used, so look
      // for the element rather than the name.
      expect(html).not.toContain('<span class="cmp-shots"')
      expect(html).not.toContain('data-gallery')
      expect(html).not.toContain('data-cmp-shot')
      expect(html).not.toContain('View all')
      // The footnote keeps the shape it has always had.
      expect(html).toMatch(/<\/table><\/div><p class="cmp-note">/)
    })

    it('offers the way into the whole set only once there are two screens', () => {
      const one = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form')] }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      expect(one).toContain('data-gallery')
      expect(one).not.toContain('View all')

      const two = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form'), shot('dedupe')] }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      expect(two).toContain('>View all 2 screens</button>')
      expect(two).toMatch(/class="cmp-viewall" data-cmp-shot="0"/)
    })

    it('widens the columns on a phone only for a table that carries screens', () => {
      const shown = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form')] }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      expect(shown).toContain('<table data-has-screens="true">')
      expect(shown).toMatch(/table\[data-has-screens\]\{min-width:calc\(170px \+ var\(--cmp-cols\) \* 200px\)\}/)
      expect(shown).toMatch(/table\[data-has-screens\][^{]*th\[scope="row"\]\{width:170px;min-width:170px\}/)
      // Three fixed tracks divide the row, so a screen is always sized as
      // the third of three would be, never stretched to fill a cell with
      // fewer: a floor of 40px, a ceiling of 96px, and 72px on a phone.
      expect(shown).toMatch(/\.cmp-shots\{display:grid;grid-template-columns:repeat\(3,1fr\)/)
      expect(shown).toMatch(/\.cmp-shot\{[^}]*justify-self:start;width:100%;min-width:40px;max-width:96px;\s*aspect-ratio:16\/10/)
      expect(shown).toMatch(/@media \(max-width:719\.98px\)\{[^@]*\.cmp-shot\{max-width:72px\}/)
      expect(shown).not.toMatch(/\.cmp-shot\{[^}]*width:52px/)
      expect(shown).not.toContain('flex:1 1 0')
    })

    it('sizes one or two screens the same as three would, never stretched to fill the cell', () => {
      // A single screen in the row name column used to grow to fill the
      // whole cell. The grid gives it only the first of three equal
      // tracks, the same width a three-screen cell's first screen gets.
      const one = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', labelImages: [shot('row')], cells: [{ text: 'One' }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      const three = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', labelImages: [shot('row'), shot('two'), shot('three')], cells: [{ text: 'One' }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      // Both renders carry the identical grid and sizing rule; the only
      // thing that changes between one screen and three is how many
      // buttons occupy the three tracks, not the CSS governing their size.
      const gridRule = /\.cmp-shots\{display:grid;grid-template-columns:repeat\(3,1fr\)[^}]*\}/
      expect(one.match(gridRule)?.[0]).toBe(three.match(gridRule)?.[0])
      expect(one).toMatch(/\.cmp-shot\{[^}]*justify-self:start;width:100%/)
    })

    it('puts an expand chip on every thumbnail, in ink at 72 per cent', () => {
      const shown = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form'), shot('two')] }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      expect(shown.match(/<span class="cmp-shot-zoom">/g)).toHaveLength(2)
      // The four corner strokes, drawn inline so nothing extra is fetched.
      expect(shown).toContain('d="M1 4V1h3M8 1h3v3M11 8v3H8M4 11H1V8"')
      expect(shown).toMatch(/\.cmp-shot-zoom\{[^}]*width:17px;height:17px/)
      expect(shown).toMatch(/\.cmp-shot-zoom\{[^}]*background:color-mix\(in srgb, var\(--ncx-ink\) 72%, transparent\)/)
      expect(shown).toMatch(/\.cmp-shot-zoom svg\{[^}]*width:9px;height:9px\}/)
      // It must never swallow the click meant for the button under it.
      expect(shown).toMatch(/\.cmp-shot-zoom\{[^}]*pointer-events:none/)
    })

    it('leaves a table with no screens on the widths it has always had', () => {
      // The one regression this branch had: every table scrolled further on
      // a phone, even the ones that gained nothing by it.
      expect(html).toContain('<table>')
      expect(html).not.toContain('data-has-screens')
      expect(html).toMatch(/@media \(max-width:719\.98px\)\{[^@]*min-width:calc\(150px \+ var\(--cmp-cols\) \* 190px\)/)
      expect(html).toMatch(/th\[scope="row"\]\{position:sticky;left:0;z-index:1;width:150px;min-width:150px/)
      expect(html).not.toContain('170px')
      // None of the screens' own rules are served to it either.
      expect(html).not.toContain('.cmp-shot{')
      expect(html).not.toContain('.cmp-viewall{')
    })

    it('lifts a thumbnail on hover and focus, with a crimson border and ring', () => {
      const shown = withShots({
        rows: [
          { id: 'r1', label: 'Customer record', cells: [{ text: 'One', images: [shot('form')] }, { text: 'Two' }, { text: 'Three' }] },
          { id: 'r2', label: 'Follow-up', cells: [{ text: 'A' }, { text: 'B' }, { text: 'C' }] },
        ],
      })
      // Crimson, not teal: the table is teal and grey, so teal would read
      // as one more label rather than as something to press.
      expect(shown).toMatch(
        /\.cmp-shot:hover,[^{]*\.cmp-shot:focus-visible\{transform:translateY\(-2px\);box-shadow:var\(--ncx-lift\);\s*border-color:var\(--ncx-crimson\)\}/,
      )
      expect(shown).toMatch(/\.cmp-shot:focus-visible\{outline:2px solid var\(--ncx-crimson\);outline-offset:2px\}/)
      expect(shown).not.toMatch(/\.cmp-shot:focus-visible\{outline:2px solid var\(--ncx-teal\)/)
    })
  })

  it('uses brand variables only, no colour codes', () => {
    const sheet = html.slice(html.indexOf('<style>'), html.indexOf('</style>'))
    expect(sheet).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/)
  })
})
