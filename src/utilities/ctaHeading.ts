/**
 * The Expanding Card CTA takes its heading as two lines of at most 48
 * characters, because the card opens out around them. Everywhere it replaced
 * the closing CTA the heading arrives as one string from the CMS, so it is
 * split here rather than in each page.
 *
 * The split is at the space nearest the middle that leaves both lines within
 * the limit. A heading with no such space, or one longer than two full lines,
 * is cut rather than left to overflow the card.
 */
export const CTA_LINE = 48

export type CtaHeadingLines = { headingLine1: string; headingLine2: string | null }

export const splitCtaHeading = (heading?: string | null): CtaHeadingLines => {
  const text = (heading || '').trim().replace(/\s+/g, ' ')
  if (!text) return { headingLine1: '', headingLine2: null }
  if (text.length <= CTA_LINE) return { headingLine1: text, headingLine2: null }

  // Every space, nearest the middle first.
  const middle = text.length / 2
  const spaces = [...text.matchAll(/ /g)]
    .map((m) => m.index as number)
    .sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))

  for (const at of spaces) {
    const first = text.slice(0, at)
    const second = text.slice(at + 1)
    if (first.length <= CTA_LINE && second.length <= CTA_LINE) {
      return { headingLine1: first, headingLine2: second }
    }
  }

  // Nothing fits: keep the first line whole to the limit and cut the rest.
  const cut = text.lastIndexOf(' ', CTA_LINE)
  const at = cut > 0 ? cut : CTA_LINE
  return { headingLine1: text.slice(0, at).trim(), headingLine2: text.slice(at).trim().slice(0, CTA_LINE) }
}

/** The subhead has no place on the card; it becomes the description, within its limit. */
export const ctaDescription = (subhead?: string | null): string | null => {
  const text = (subhead || '').trim()
  if (!text) return null
  return text.length <= 260 ? text : text.slice(0, 259).trimEnd() + '\u2026'
}
