import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ContactFormBlock } from '@/blocks/ContactForm/Component'
import { isSplitContact } from '@/blocks/ContactForm/split'

/** The contact form's split layout: copy on navy to the left, the form beside it. */

const render = (props: Record<string, unknown>) =>
  renderToStaticMarkup(
    React.createElement(ContactFormBlock, { label: 'Get in touch', heading: 'Tell us', intro: 'We will show you.', ...props }),
  )

describe('the split layout', () => {
  const html = render({ layout: 'split', headingLevel: 'h1', leading: React.createElement('nav', { id: 'crumbs' }) })

  it('puts the breadcrumbs and copy on the navy panel, and the same form beside it', () => {
    expect(html).toContain('class="ncx-contact ncx-contact--split"')
    expect(html).toMatch(/class="cs-left".*class="cs-lead"><nav id="crumbs">.*<h1>Tell us<\/h1>.*class="cs-right"/s)
    for (const id of ['ncx-name', 'ncx-company', 'ncx-email', 'ncx-mobile', 'ncx-message', 'ncx-website']) expect(html).toContain(`id="${id}"`)
    expect(html.match(/class="field half"/g)).toHaveLength(4)
  })

  it('tags the rings as loops, so they stop at reduced motion', () => {
    expect(html.match(/class="cs-ring cs-ring-\d" data-loop=""/g)).toHaveLength(4)
  })

  it('leaves the standard layout as it was', () => {
    const standard = render({})
    expect(standard).toContain('class="ncx-contact ncx-container"')
    expect(standard).not.toContain('cs-left')
  })

  it('is flush and leads the page only as a split contact form', () => {
    expect(isSplitContact({ blockType: 'contactForm', layout: 'split' })).toBe(true)
    expect(isSplitContact({ blockType: 'contactForm', layout: 'standard' })).toBe(false)
    expect(isSplitContact({ blockType: 'contactForm' })).toBe(false)
    expect(isSplitContact({ blockType: 'content', layout: 'split' })).toBe(false)
    expect(isSplitContact(undefined)).toBe(false)
  })
})
