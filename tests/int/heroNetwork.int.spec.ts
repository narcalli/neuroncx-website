import React from 'react'
import { renderToReadableStream, renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/components/PayloadRedirects', () => ({ PayloadRedirects: () => null }))
vi.mock('@/components/LivePreviewListener', () => ({ LivePreviewListener: () => null }))
vi.mock('@/utilities/clusters', () => ({ loadClusterPages: async () => [] }))

import { HeroNetworkBlock, highlightParts } from '@/blocks/HeroNetwork/Component'
import { EDGES, lineOpacity, NODES, speedOf } from '@/blocks/HeroNetwork/geometry'
import { PageView } from '@/components/PageView'
import type { HeroNetworkBlock as Props, Page } from '@/payload-types'

/** Hero (network): the dark home page hero, as the server draws it. */

const base: Props = {
  blockType: 'heroNetwork',
  headline: 'AI Harness for CRM, CX and Automations',
  highlight: 'AI Harness',
  intro: 'NeuronCx is an AI harness that goes beyond SaaS silos.',
  headingSize: 60,
  introMaxWidth: 820,
  buttons: [
    { type: 'custom', url: '/contact', label: 'Book a demo ' },
    { type: 'section', section: 'platform', label: ' Explore Platform' },
  ],
}
const render = (p: Partial<Props> = {}) => renderToStaticMarkup(React.createElement(HeroNetworkBlock, { ...base, ...p }))

const toHtml = async (node: React.ReactNode): Promise<string> => {
  const stream = await renderToReadableStream(React.createElement(React.Fragment, null, node))
  await stream.allReady
  return (await new Response(stream).text()).replace(/<!-- -->/g, '')
}

describe('the page', () => {
  it('gives the hero the one H1 when it comes first on a page with no page hero', async () => {
    const page = {
      id: 'home',
      title: 'Home',
      slug: 'home',
      hero: { type: 'none' },
      layout: [{ ...base, id: 'b1' }, { blockType: 'statHero', headline: 'Below' }],
    } as unknown as Page
    const html = await toHtml(await PageView({ page, url: '/', draft: false }))
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(html).toMatch(/<h1><span class="hn-hl">AI Harness<\/span> for CRM, CX and Automations<\/h1>/)
    expect(html).toContain('<h2>Below</h2>')
  })
})

describe('the server drawing', () => {
  const html = render({ id: 'abc123' })

  it('is dark for the header, with a real background colour under the gradient', () => {
    expect(html).toMatch(/<section class="ncx-hn" data-nav="dark" data-hn="hn-abc123"/)
    expect(html).toContain('background-color:var(--ncx-deep)')
  })

  it('draws the 12 nodes and 16 lines of the design, still, before any script', () => {
    expect(NODES).toHaveLength(12)
    expect(EDGES).toHaveLength(16)
    expect(html.match(/<circle /g)).toHaveLength(12)
    expect(html.match(/<line /g)).toHaveLength(16)
    expect(html.match(/<linearGradient /g)).toHaveLength(16)
    expect(html).toContain('viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice"')
    // The first line, at rest: from node 0 to node 1, the brighter opacity, flowing forward.
    expect(html).toContain(
      '<line class="hn-line" x1="86" y1="142" x2="317" y2="246" stroke="url(#hn-abc123-g0)" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.62"></line>',
    )
    expect([0, 1, 2, 3].map(lineOpacity)).toEqual([0.62, 0.48, 0.48, 0.62])
    expect(html).toContain('<line class="hn-line hn-rev"')
  })

  it('gives each block on a page its own gradient ids', () => {
    const two = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(HeroNetworkBlock, base),
        React.createElement(HeroNetworkBlock, base),
      ),
    )
    const ids = [...two.matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => m[1])
    expect(ids).toHaveLength(32)
    expect(new Set(ids).size).toBe(32)
    for (const id of ids) expect(id).toMatch(/^[\w-]+$/)
    const other = render({ id: 'def456' })
    expect(other).toContain('id="hn-def456-g0"')
    expect(other).not.toContain('hn-abc123')
  })
})

describe('the text', () => {
  it('shows the highlight in the title', () => {
    expect(highlightParts('AI Harness for CRM', 'AI Harness')).toEqual([
      { text: 'AI Harness', hl: true },
      { text: ' for CRM', hl: false },
    ])
    expect(highlightParts('AI Harness for CRM', 'missing')).toEqual([{ text: 'AI Harness for CRM', hl: false }])
    expect(render({ highlight: 'CRM, CX' })).toContain('<h1>AI Harness for <span class="hn-hl">CRM, CX</span> and Automations</h1>')
    expect(render({ highlight: null })).toContain('<h1>AI Harness for CRM, CX and Automations</h1>')
  })

  it('leaves the eyebrow out when empty, and shows it as plain text when set', () => {
    expect(render({ eyebrow: '  ' })).not.toContain('<p class="hn-eyebrow"')
    expect(render({ eyebrow: 'Enterprise AI' })).toContain('<p class="hn-eyebrow">Enterprise AI</p>')
  })

  it('draws the buttons with trimmed labels, the first primary, the second secondary, 6px corners', () => {
    const html = render()
    expect(html).toContain('<a class="hn-btn hn-btn--primary" href="/contact">Book a demo</a>')
    expect(html).toContain('<a class="hn-btn hn-btn--secondary" href="#platform">Explore Platform</a>')
    expect(html).toMatch(/\.ncx-hn \.hn-btn\{[^}]*border-radius:6px/)
    expect(render({ buttons: [{ type: 'custom', url: '/x', label: '   ' }] })).not.toContain('<div class="hn-cta"')
  })

  it('sizes the title and intro from the block, within their limits', () => {
    expect(render({ headingSize: 48, introMaxWidth: 700 })).toContain('style="--hn-h:48px;--hn-intro:700px"')
    expect(render({ headingSize: 99, introMaxWidth: 100 })).toContain('style="--hn-h:64px;--hn-intro:560px"')
    expect(render({ headingSize: null, introMaxWidth: null } as never)).toContain('style="--hn-h:60px;--hn-intro:820px"')
  })
})

describe('the speed setting', () => {
  it('scales time by 0.7, 1 and 1.3', () => {
    expect([speedOf('slower'), speedOf('normal'), speedOf('faster'), speedOf(null)]).toEqual([0.7, 1, 1.3, 1])
  })
})
