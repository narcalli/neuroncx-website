import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { closingSlot, isClosingCta } from '@/blocks/closingSlot'
import { closedInset, ExpandingCardCtaBlock } from '@/blocks/ExpandingCardCta/Component'
import { WORDMARK_PATH } from '@/blocks/ExpandingCardCta/wordmarkPath'

/** Expanding Card CTA: the closed card's size, the server HTML, its scoped CSS and where it is looked up. */

// The component's own props: the Background wordmark group may be missing, as on blocks saved before it existed.
type Props = React.ComponentProps<typeof ExpandingCardCtaBlock>

const BASE: Props = {
  blockType: 'expandingCardCta',
  headingLine1: 'Run every conversation',
  headingLine2: 'from one place.',
  description: 'One record for acquisition, engagement and retention.',
  ctaLabel: 'Book a demo',
  ctaUrl: '/contact',
  startShape: 'square',
}

const render = (p: Partial<Props> = {}) => renderToStaticMarkup(React.createElement(ExpandingCardCtaBlock, { ...BASE, ...p }))
/** The HTML without the inline <style>, so attribute checks do not match the CSS text. */
const markup = (p: Partial<Props> = {}) => render(p).replace(/<style>[\s\S]*?<\/style>/, '')

/** The closed card's width and height from an inset string, for a w x h panel. */
const card = (w: number, h: number, shape: Props['startShape']) => {
  const [top, right, bottom, left] = closedInset(w, h, shape).match(/[\d.]+(?=px)/g)!.map(Number)
  return { w: +(w - left - right).toFixed(1), h: +(h - top - bottom).toFixed(1) }
}

describe('the closed card', () => {
  it('is worked out in pixels, rounded 18px, and centred', () => {
    expect(closedInset(1440, 666, 'square')).toMatch(/^inset\([\d.]+px [\d.]+px [\d.]+px [\d.]+px round 18px\)$/)
    const [top, right, bottom, left] = closedInset(1440, 666, 'square').match(/[\d.]+(?=px)/g)!.map(Number)
    expect(top).toBe(bottom)
    expect(left).toBe(right)
  })

  it('stays square at 1440, 1024 and 768 wide', () => {
    for (const [w, h] of [
      [1440, 666],
      [1024, 568],
      [768, 594],
    ]) {
      const c = card(w, h, 'square')
      expect(c.w, `${w}`).toBeCloseTo(c.h, 0)
    }
    // At 1440 x 666 the height limit wins: 666 * 0.52.
    expect(card(1440, 666, 'square').h).toBeCloseTo(666 * 0.52, 0)
  })

  it('is taller than wide as a tall square, and 1.85 times as wide as tall as a wide card', () => {
    const tall = card(1440, 666, 'portrait')
    expect(tall.w / tall.h).toBeCloseTo(0.78, 2)
    const wide = card(1440, 666, 'wide')
    expect(wide.w / wide.h).toBeCloseTo(1.85, 2)
  })

  it('uses the phone size below 700px wide for every shape, and never covers more than 92% by 86%', () => {
    // 390 x 556: side = min(390 * 0.62, 556 * 0.34) = 189.04.
    expect(card(390, 556, 'square').h).toBeCloseTo(189, 0)
    expect(card(390, 556, 'portrait').h).toBeCloseTo(189, 0)
    const wide = card(390, 556, 'wide')
    expect(wide.w).toBeCloseTo(189.04 * 1.85, 0)
    // A wide card on a very wide, short panel stops at 92% of the width.
    expect(card(699, 2000, 'wide').w).toBeLessThanOrEqual(699 * 0.92 + 0.1)
    expect(card(100, 1000, 'square').w).toBeLessThanOrEqual(92)
  })

  it('with the wordmark on, centres on the content above it, held to 86% of that space and clear of the letters', () => {
    const insets = (room: { above: number; centre: number }, w = 1440, h = 666, shape: Props['startShape'] = 'square') =>
      closedInset(w, h, shape, room).match(/[\d.]+(?=px)/g)!.map(Number)
    // 1440 x 666, the wordmark from 550 down, the content's middle at 303: the same square, centred at 303.
    const [top, right, bottom, left] = insets({ above: 550, centre: 303 })
    const side = 666 * 0.52
    expect(666 - top - bottom).toBeCloseTo(side, 0)
    expect(1440 - left - right).toBeCloseTo(side, 0)
    expect(top + (666 - top - bottom) / 2).toBeCloseTo(303, 0)
    // Little room above the wordmark: the side shrinks to 86% of it, and the square keeps its shape.
    const [t2, r2, b2, l2] = insets({ above: 300, centre: 150 })
    expect(666 - t2 - b2).toBeCloseTo(300 * 0.86, 0)
    expect(1440 - l2 - r2).toBeCloseTo(300 * 0.86, 0)
    // Content low in that space: the card stops at the wordmark's top, so no letter shows inside it.
    const [t3, , b3] = insets({ above: 500, centre: 400 })
    expect(666 - b3).toBeLessThanOrEqual(500 + 0.1)
    expect(t3).toBeGreaterThanOrEqual(0)
  })

  it('with the wordmark on, fits the window below the in-view line, so all of it is seen as it opens', () => {
    // A 657px high window: the card opens with its centre at 80%, so it gets 2 x 20% of 657, less 16px at each end.
    const [t, , b] = closedInset(1366, 594, 'square', { above: 500, centre: 260, view: 657 }).match(/[\d.]+(?=px)/g)!.map(Number)
    expect(594 - t - b).toBeCloseTo(2 * 0.2 * 657 - 32, 0)
    // A tall window leaves the size alone.
    const [t2, , b2] = closedInset(1366, 594, 'square', { above: 500, centre: 260, view: 1200 }).match(/[\d.]+(?=px)/g)!.map(Number)
    expect(594 - t2 - b2).toBeCloseTo(594 * 0.52, 0)
  })
})

describe('the server HTML', () => {
  it('is the open panel: no closed card, no hidden text, nothing to undo when motion is off', () => {
    const html = markup()
    expect(html).not.toContain('clip-path')
    expect(html).not.toContain('data-state=')
    expect(html).toContain('<section class="ncx-expanding-cta" data-shape="square"')
  })

  it('has one h2 with a clipping wrapper per line, the second only when set', () => {
    expect(render()).toMatch(
      /<h2 class="ecc-heading"><span class="ecc-line"><span class="ecc-line-text">Run every conversation<\/span><\/span><span class="ecc-line"><span class="ecc-line-text">from one place\.<\/span><\/span><\/h2>/,
    )
    expect(render({ headingLine2: null }).match(/class="ecc-line"/g)).toHaveLength(1)
  })

  it('marks the lower half of the panel, from where the closed card centre sits, for the in-view line', () => {
    expect(render()).toContain('<span class="ecc-middle" aria-hidden="true"></span>')
    expect(render()).toContain('.ncx-expanding-cta .ecc-middle{position:absolute;top:50%;bottom:0;left:0;width:100%;pointer-events:none}')
  })

  it('has a real link with a hidden arrow, and a hidden scan line', () => {
    const html = render()
    expect(html).toContain('<a class="ecc-btn" href="/contact"><span class="ecc-btn-label">Book a demo</span><svg class="ecc-btn-arrow"')
    expect(html).toMatch(/<svg class="ecc-btn-arrow"[^>]*aria-hidden="true"/)
    expect(html).toContain('<span class="ecc-scan" aria-hidden="true"></span>')
  })

  it('goes straight from the heading to the button when there is no description', () => {
    for (const description of [null, '']) {
      const html = markup({ description } as Partial<Props>)
      expect(html).not.toContain('ecc-desc')
      expect(html).toMatch(/<\/h2><a class="ecc-btn" href="\/contact">/)
    }
  })

  it('draws nothing without a first heading line', () => {
    expect(render({ headingLine1: '' })).toBe('')
  })
})

describe('the background wordmark', () => {
  const MARK = `<div class="ecc-mark" aria-hidden="true"><div class="ecc-mark-word"><svg viewBox="0 0 5065 710" focusable="false" fill="currentColor"><path d="${WORDMARK_PATH}"></path></svg>`

  it('is drawn last in the panel, after the inner column, as a hidden path with no text', () => {
    const html = markup()
    expect(html).toContain(`</a></div>${MARK}`)
    expect(html).toMatch(/<\/svg><\/div><\/div><\/div><\/div><\/section>$/)
    expect(html).toMatch(/<div class="ecc-panel" data-mark="">/)
    expect(html.slice(html.indexOf('ecc-mark'))).not.toMatch(/<text|NeuronCx|<a |<h\d/)
  })

  it('carries a second copy of the letters for the glow, filled with its own crimson gradient', () => {
    const html = markup()
    const glow = html.match(/<svg class="ecc-mark-glow" viewBox="0 0 5065 710" focusable="false" fill="url\(#([\w-]+)\)">/)
    expect(glow).toBeTruthy()
    expect(html).toContain(`<linearGradient id="${glow![1]}" gradientUnits="userSpaceOnUse"`)
    expect(html).toContain('style="stop-color:var(--ncx-wm-glow-from)"')
    expect(html).toContain('<stop offset="0.55" style="stop-color:var(--ncx-crimson)"></stop>')
    expect(html).toContain('style="stop-color:var(--ncx-wm-glow-to)"')
    expect(html.match(new RegExp(`d="${WORDMARK_PATH.slice(0, 40).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g'))).toHaveLength(2)
    // Unlit on the server: the script lights it, at level on only.
    expect(html).not.toContain('data-lit')
    expect(html).not.toContain('data-glow')
  })

  it('gives two blocks on one page their own gradient', () => {
    const two = renderToStaticMarkup(
      React.createElement(React.Fragment, null, React.createElement(ExpandingCardCtaBlock, BASE), React.createElement(ExpandingCardCtaBlock, BASE)),
    )
    const ids = [...two.matchAll(/<linearGradient id="([\w-]+)"/g)].map((m) => m[1])
    expect(ids).toHaveLength(2)
    expect(ids[0]).not.toBe(ids[1])
  })

  it('shows at medium on a block saved before it existed', () => {
    const html = markup({ backgroundWordmark: undefined })
    expect(html).toContain(MARK)
    expect(html).toContain('style="--ncx-wordmark-alpha:0.12"')
  })

  it('takes its strength from the block: subtle 0.08, medium 0.12, strong 0.16', () => {
    for (const [strength, alpha] of [['subtle', '0.08'], ['medium', '0.12'], ['strong', '0.16']] as const) {
      expect(markup({ backgroundWordmark: { show: true, strength } })).toContain(`style="--ncx-wordmark-alpha:${alpha}"`)
    }
  })

  it('switched off, leaves the panel as it was: no wordmark, no column, no alpha', () => {
    const html = markup({ backgroundWordmark: { show: false, strength: 'medium' } })
    expect(html).not.toContain('ecc-mark')
    expect(html).not.toContain('data-mark')
    expect(html).not.toContain('--ncx-wordmark-alpha')
    expect(html).toContain('<div class="ecc-panel">')
  })
})

describe('its CSS', () => {
  const css = render().match(/<style>([\s\S]*?)<\/style>/)![1]
  const rules = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '')
    .replace(/@media[^{]*\{/g, '')
    .split('}')
    .map((r) => r.split('{')[0].trim())
    .filter(Boolean)

  it('scopes every rule to .ncx-expanding-cta, and never touches .ncx-closing', () => {
    for (const selector of rules) for (const part of selector.split(',')) expect(part.trim(), part).toMatch(/^\.ncx-expanding-cta/)
    expect(css).not.toContain('ncx-closing')
  })

  it('leaves teal alone, and takes its easing from the tokens', () => {
    expect(css).not.toContain('--ncx-teal')
    expect(css).toContain('cubic-bezier(.22,1,.36,1)')
    expect(css.replace(/cubic-bezier\(\.22,1,\.36,1\)/g, '')).not.toContain('cubic-bezier')
  })

  it('runs the text in turn when open, and the scan line once at level on', () => {
    expect(css).toContain('[data-state="armed"] .ecc-line-text{transform:translateY(110%)}')
    expect(css).toContain('[data-state="open"] .ecc-line-text{transition:transform 900ms')
    expect(css).toContain('[data-state="open"] .ecc-line + .ecc-line .ecc-line-text{transition-delay:110ms}')
    expect(css).toContain('[data-state="open"] .ecc-desc{transition:opacity 760ms cubic-bezier(.22,1,.36,1) 300ms')
    expect(css).toContain('[data-state="open"] .ecc-btn{transition:opacity 760ms cubic-bezier(.22,1,.36,1) 560ms')
    expect(css).toContain('[data-state="open"][data-scan] .ecc-scan{animation:ecc-scan 1200ms cubic-bezier(.22,1,.36,1) 60ms 1 both}')
    expect(markup()).not.toContain('data-loop')
  })

  it('lays the wordmark on the panel edge, showing 85% of the letters, faded before the edge', () => {
    expect(css).toContain('.ncx-expanding-cta .ecc-panel[data-mark]{flex-direction:column;align-items:stretch;padding-bottom:0}')
    expect(css).toContain('.ncx-expanding-cta .ecc-panel[data-mark] .ecc-inner{flex:1;margin:0 auto;justify-content:center}')
    expect(css).toContain('width:70%;margin-top:40px;overflow:hidden;')
    expect(css).toContain('aspect-ratio:5065 / 603.5;')
    expect(css).toContain('color:rgb(255 255 255 / var(--ncx-wordmark-alpha))')
    expect(css).toContain('-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 48%,transparent 100%);')
    expect(css).toContain('\n    mask-image:linear-gradient(to bottom,#000 0%,#000 48%,transparent 100%);')
    const narrow = css.slice(css.indexOf('@media (max-width:699.98px)'))
    expect(narrow).toContain('.ecc-mark{color:rgb(255 255 255 / calc(var(--ncx-wordmark-alpha) * .85))}')
  })

  it('lights the glow through a soft moving circle, 240px wide and 110px below 600px, hidden at rest', () => {
    expect(css).toContain('--wm-x:-9999px;--wm-y:50%;--wm-r:240px}')
    expect(css).toContain('.ncx-expanding-cta .ecc-mark .ecc-mark-glow{position:absolute;top:0;left:0;opacity:0;transition:opacity 400ms cubic-bezier(.22,1,.36,1);')
    const mask = 'radial-gradient(circle var(--wm-r) at var(--wm-x) var(--wm-y),#000 0%,rgba(0,0,0,.4) 45%,transparent 100%)'
    expect(css).toContain(`-webkit-mask-image:${mask};`)
    expect(css).toContain(`\n    mask-image:${mask}}`)
    expect(css).toContain('.ncx-expanding-cta .ecc-mark[data-lit] .ecc-mark-glow{opacity:.9}')
    expect(css).toContain('accepted exception to the "transform and\n     opacity only" rule')
    expect(css.slice(css.indexOf('@media (max-width:599.98px)'))).toContain('.ecc-mark{--wm-r:110px}')
  })

  it('rests the glow at 78% across and 60% down without hover, once the word has risen', () => {
    expect(css).toContain('.ncx-expanding-cta[data-glow="touch"] .ecc-mark{--wm-x:78%;--wm-y:60%}')
    expect(css).toContain('.ncx-expanding-cta[data-glow="touch"]:not([data-state="armed"]) .ecc-mark-glow{opacity:.72}')
    expect(css).toContain('.ncx-expanding-cta[data-glow="touch"][data-state="open"] .ecc-mark-glow{transition-delay:1800ms}')
  })

  it('raises the word into place as the card opens, at level on only, inside its crop', () => {
    expect(css).toContain('.ncx-expanding-cta[data-state="armed"][data-scan] .ecc-mark-word{opacity:0;transform:translateY(35%)}')
    expect(css).toContain(
      '.ncx-expanding-cta[data-state="open"][data-scan] .ecc-mark-word{transition:opacity 1100ms cubic-bezier(.22,1,.36,1) 700ms,transform 1100ms cubic-bezier(.22,1,.36,1) 700ms}',
    )
  })

  it('narrows the panel and widens the button below 880px', () => {
    const phone = css.slice(css.indexOf('@media (max-width:879.98px)'))
    expect(phone).toContain('.ecc-panel{padding:72px 22px;min-height:66vh}')
    expect(phone).toContain('.ecc-btn{width:100%;justify-content:center')
  })
})

describe('as a closing call to action', () => {
  // endsPage (RenderSections.tsx) and IndustryEntryPage.tsx ask isClosingCta.
  it('ends the page wherever the closing CTA block does', () => {
    expect(isClosingCta('expandingCardCta')).toBe(true)
    expect(isClosingCta('closingCta')).toBe(true)
    expect(isClosingCta('agenticClosing')).toBe(false)
    expect(closingSlot([{ blockType: 'content' }, { blockType: 'expandingCardCta' }])).toBe(1)
    expect(closingSlot([{ blockType: 'expandingCardCta', hidden: true }])).toBe(1)
  })
})
