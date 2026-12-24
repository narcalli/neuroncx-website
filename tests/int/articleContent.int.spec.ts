import { describe, expect, it } from 'vitest'

import { isBoldHeading, readingMinutes, tidyArticle } from '@/utilities/articleContent'

/** An article body made ready for the page. */

const text = (t: string, format = 0) => ({ type: 'text', text: t, format })
const para = (...children: object[]) => ({ type: 'paragraph', children }) as any
const doc = (...nodes: object[]) => ({ root: { type: 'root', children: nodes } }) as any

describe('bold lines as headings', () => {
  it('takes a short line, bold all through, that does not end a sentence', () => {
    expect(isBoldHeading(para(text('What can AI do without asking?', 1)))).toBe(true)
    expect(isBoldHeading(para(text('Where it matters most', 1 | 2)))).toBe(true)
  })

  it('leaves ordinary text, a bold lead-in, a sentence and a long line alone', () => {
    expect(isBoldHeading(para(text('Plain words')))).toBe(false)
    expect(isBoldHeading(para(text('Adding a note for staff:', 1), text(' little harm.')))).toBe(false)
    expect(isBoldHeading(para(text('A whole bold sentence.', 1)))).toBe(false)
    expect(isBoldHeading(para(text('Ask the vendor three things:', 1)))).toBe(false)
    expect(isBoldHeading(para(text('one two three four five six seven eight nine ten eleven twelve thirteen', 1)))).toBe(false)
    expect(isBoldHeading({ type: 'heading', children: [text('Already a heading', 1)] })).toBe(false)
  })
})

describe('tidying an article', () => {
  it('drops empty paragraphs and turns bold lines into H2s without the bold', () => {
    const out = tidyArticle(doc(para(), para(text('  ')), para(text('Who should confirm?', 1)), para(text('Text.'))))!
    const kids = out.root.children as any[]
    expect(kids).toHaveLength(2)
    expect(kids[0]).toMatchObject({ type: 'heading', tag: 'h2' })
    expect(kids[0].children[0].format).toBe(0)
    expect(kids[1].type).toBe('paragraph')
  })

  it('returns a copy and nothing for no content', () => {
    const input = doc(para(text('Keep me', 1)))
    tidyArticle(input)
    expect(input.root.children[0].type).toBe('paragraph')
    expect(tidyArticle(null)).toBeNull()
  })
})

describe('reading time', () => {
  it('counts about 220 words a minute, never under one', () => {
    expect(readingMinutes(doc(para(text(Array(880).fill('word').join(' ')))))).toBe(4)
    expect(readingMinutes(doc(para(text('short'))))).toBe(1)
    expect(readingMinutes(null)).toBe(1)
  })
})
