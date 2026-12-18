import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CardDesign } from '@/components/cards/registry'
import type { CardItem } from '@/components/cards/types'

/** The directory card design, as the Integrations section on the home page uses it. */

const item = (id: string, badge: string): CardItem => ({ id, title: id, text: `${id} summary`, initial: id[0], badge })

describe('the directory design', () => {
  const html = renderToStaticMarkup(
    React.createElement(CardDesign, { design: 'directory', items: [item('DocPulse', 'EMR'), item('Exotel', 'Telephony')], columns: 3 }),
  )

  it("brings the story card's styles, so its cards are drawn on a page with no Customer Directory block", () => {
    expect(html).toContain('.ncx-sc{display:flex;flex-direction:column')
    expect(html).toContain('.ncx-sc__photo--1{')
  })

  it("sets the placeholder art's colours the cards' gradients read", () => {
    expect(html).toMatch(/\.ncx-cdir\{--art-navy-2:#2E3A63;[^}]*--art-ocean:#4E70BA;/)
  })
})
