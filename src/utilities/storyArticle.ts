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
 * Body text: a paragraph, list or table with words, an image, a Quote or a
 * Results block. Headings and Section headings alone are not, so a story
 * that only has its headings typed in is not shown yet.
 */
const isBody = (n: Node): boolean => {
  if (n.type === 'paragraph' || n.type === 'list' || n.type === 'table') return hasWords(n)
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

/** A heading the contents list can use: its level (2 for H2 and Section headings, 3 for H3) and title. */
const headingOf = (n: Node): { level: 2 | 3; title: string } | null => {
  let level: 2 | 3 | null = null
  let title = ''
  if (n.type === 'heading' && (n.tag === 'h2' || n.tag === 'h3')) {
    level = n.tag === 'h2' ? 2 : 3
    title = textOf(n).trim()
  } else if (n.type === 'block' && n.fields?.blockType === 'storySection') {
    level = 2
    title = String(n.fields.heading ?? '').trim()
  }
  return level && title ? { level, title } : null
}

/**
 * Prepares a customer story for the page. Every H2, H3 and Section heading
 * gets an anchor (read by the heading and Section heading converters in
 * components/RichText). The "On this page" list is the H2s and Section
 * headings, in order, when the story has at least two of them. A story with
 * fewer, whose sections are H3s, lists its H2s and H3s together, in order,
 * so it still gets a list. Anchors never repeat each other or the ids in
 * `reserved`. Returns a copy, so the CMS data is never changed.
 */
export const prepareStory = (
  story: { root?: { children?: unknown[] } } | null | undefined,
  reserved: string[] = [],
): { story: DefaultTypedEditorState | null; outline: StoryOutlineItem[]; hasBody: boolean } => {
  const nodes = (story?.root?.children || []) as Node[]
  if (!story?.root || !nodes.length) return { story: null, outline: [], hasBody: false }

  const headings = nodes.map(headingOf)
  const sections = headings.filter((h) => h?.level === 2).length
  const listed = (level: 2 | 3) => sections >= 2 ? level === 2 : true

  const used = new Set(reserved)
  const outline: StoryOutlineItem[] = []
  const children = nodes.map((n, i) => {
    const heading = headings[i]
    if (!heading) return n
    const base = slugify(heading.title)
    let id = base
    for (let k = 2; used.has(id); k++) id = `${base}-${k}`
    used.add(id)
    if (listed(heading.level)) outline.push({ id, title: heading.title })
    return { ...n, anchorId: id }
  })

  return {
    story: { ...story, root: { ...story.root, children } } as unknown as DefaultTypedEditorState,
    outline,
    hasBody: nodes.some(isBody),
  }
}
