import type { Post } from '@/payload-types'

/**
 * An article's body made ready for the page: empty paragraphs dropped (they
 * left a gap above the text), and short lines written in bold all through
 * shown as section headings (H2), as text pasted from LinkedIn writes its
 * headings. Returns a copy; the CMS data is never changed.
 */

type Node = { type?: string; tag?: string; text?: string; format?: number; children?: Node[]; [k: string]: unknown }

const BOLD = 1
const HEADING_MAX_WORDS = 12

export const textOf = (n: Node): string => (typeof n.text === 'string' ? n.text : (n.children ?? []).map(textOf).join(''))

/** A short paragraph, bold all through, that does not end a sentence or lead into a list. */
export const isBoldHeading = (n: Node): boolean => {
  if (n.type !== 'paragraph') return false
  const texts = (n.children ?? []).filter((c) => c.type === 'text')
  if (!texts.length || texts.length !== (n.children ?? []).length) return false
  const text = textOf(n).trim()
  const words = text.split(/\s+/).filter(Boolean)
  return texts.every((c) => ((c.format ?? 0) & BOLD) === BOLD) && words.length > 0 && words.length <= HEADING_MAX_WORDS && !/[.:]$/.test(text)
}

export const tidyArticle = (content: Post['content'] | null | undefined): Post['content'] | null => {
  if (!content?.root) return null
  const children = (content.root.children ?? []) as Node[]
  const kept = children
    .filter((n) => !(n.type === 'paragraph' && !textOf(n).trim()))
    .map((n) =>
      isBoldHeading(n)
        ? { ...n, type: 'heading', tag: 'h2', children: (n.children ?? []).map((c) => ({ ...c, format: (c.format ?? 0) & ~BOLD })) }
        : n,
    )
  return { ...content, root: { ...content.root, children: kept as never } }
}

/** Minutes to read at about 220 words a minute, never less than one. */
export const readingMinutes = (content: Post['content'] | null | undefined): number => {
  const words = ((content?.root?.children ?? []) as Node[]).reduce(
    (sum, n) => sum + textOf(n).split(/\s+/).filter(Boolean).length,
    0,
  )
  return Math.max(1, Math.round(words / 220))
}
