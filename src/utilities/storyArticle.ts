import type { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'

import { slugify } from '@/blocks/Content/legalOutline'

export type StoryOutlineItem = { id: string; title: string }

type Node = {
  type?: string
  tag?: string
  text?: string
  children?: Node[]
  fields?: Record<string, unknown>
  value?: unknown
  anchorId?: string
}

type Row = { metric?: unknown; value?: unknown }

const textOf = (n: Node): string => n.text ?? (n.children || []).map(textOf).join('')
const hasWords = (n: Node) => textOf(n).trim().length > 0

/**
 * Body text: a paragraph with words, a list, an image, a Quote or a Results
 * block. Headings and Section headings alone are not, so a story that only
 * has its headings typed in does not replace the old story fields yet.
 */
const isBody = (n: Node): boolean => {
  if (n.type === 'paragraph' || n.type === 'list') return hasWords(n)
  if (n.type === 'upload') return Boolean(n.value)
  if (n.type !== 'block') return false
  const f = n.fields || {}
  switch (f.blockType) {
    case 'storyQuote':
      return Boolean(String(f.quote ?? '').trim())
    case 'storyResults':
      return Array.isArray(f.results) && (f.results as Row[]).some((r) => Boolean(r?.metric && r?.value))
    case 'mediaBlock':
      return Boolean(f.media)
    default:
      return false
  }
}

const sectionTitle = (n: Node): string | null => {
  if (n.type === 'heading' && n.tag === 'h2') return textOf(n).trim() || null
  if (n.type === 'block' && n.fields?.blockType === 'storySection') return String(n.fields.heading ?? '').trim() || null
  return null
}

/**
 * Prepares a customer story for the page. Every plain H2 and every Section
 * heading gets an anchor (read by the heading and Section heading converters
 * in components/RichText) and an entry in the "On this page" list, in order.
 * H3s are not listed. Anchors never repeat each other or the ids in
 * `reserved`. Returns a copy, so the CMS data is never changed.
 */
export const prepareStory = (
  story: { root?: { children?: unknown[] } } | null | undefined,
  reserved: string[] = [],
): { story: DefaultTypedEditorState | null; outline: StoryOutlineItem[]; hasBody: boolean } => {
  const nodes = (story?.root?.children || []) as Node[]
  if (!story?.root || !nodes.length) return { story: null, outline: [], hasBody: false }

  const used = new Set(reserved)
  const outline: StoryOutlineItem[] = []
  const children = nodes.map((n) => {
    const title = sectionTitle(n)
    if (!title) return n
    const base = slugify(title)
    let id = base
    for (let i = 2; used.has(id); i++) id = `${base}-${i}`
    used.add(id)
    outline.push({ id, title })
    return { ...n, anchorId: id }
  })

  return {
    story: { ...story, root: { ...story.root, children } } as unknown as DefaultTypedEditorState,
    outline,
    hasBody: nodes.some(isBody),
  }
}
