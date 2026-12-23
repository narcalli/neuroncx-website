import type { Post } from '@/payload-types'
import { CMS_TAG, getMany } from '@/utilities/cms'

/**
 * Article lists for the Article grid block and the related articles under a
 * post. Published articles only, newest first; hand-picked ones keep the
 * editor's order. Every fetch carries the `posts` tag, which the CMS refreshes
 * when an article or a topic changes.
 */

const POSTS_TAGS = { tags: [CMS_TAG, 'posts'] }

const idOf = (v: unknown): string | null =>
  typeof v === 'string' ? v : v && typeof v === 'object' && 'id' in v ? String((v as { id: unknown }).id) : null

/** Published posts matching a filter, newest first. depth 1 brings each post's topic. */
const published = (where: Record<string, string>, limit: number) =>
  getMany<Post>(
    'posts',
    { 'where[_status][equals]': 'published', sort: '-publishedAt', limit, depth: 1, ...where },
    POSTS_TAGS,
  )

/** The posts with these ids that are published, in the order given. */
export const publishedInOrder = async (ids: string[]): Promise<Post[]> => {
  if (!ids.length) return []
  const found = await published({ 'where[id][in]': ids.join(',') }, ids.length)
  const byId = new Map(found.map((p) => [String(p.id), p]))
  return ids.map((id) => byId.get(id)).filter((p): p is Post => Boolean(p))
}

export type GridMode = 'latest' | 'topic' | 'industry' | 'selection'

/** The Article grid block's articles, at most 3. */
export const gridArticles = async ({
  populateBy,
  topic,
  industry,
  selectedPosts,
  limit,
}: {
  populateBy?: GridMode | null
  topic?: unknown
  industry?: string | null
  selectedPosts?: unknown[] | null
  limit?: number | null
}): Promise<Post[]> => {
  const max = Math.min(Math.max(Math.round(limit || 3), 1), 3)
  switch (populateBy ?? 'latest') {
    case 'topic': {
      const id = idOf(topic)
      return id ? published({ 'where[categories][in]': id }, max) : []
    }
    case 'industry':
      return industry ? published({ 'where[industry][equals]': industry }, max) : []
    case 'selection':
      return publishedInOrder(
        (selectedPosts ?? [])
          .map(idOf)
          .filter((id): id is string => Boolean(id))
          .slice(0, 3),
      )
    default:
      return published({}, max)
  }
}

/**
 * Up to 3 related articles for a post. Hand-picked ones, when there are any,
 * and nothing else. Otherwise the same topic, then the same industry, newest
 * first, never the post itself and never twice. Never padded with unrelated
 * articles: with no match there are none.
 */
export const relatedArticles = async (post: Pick<Post, 'id' | 'relatedPosts' | 'categories' | 'industry'>): Promise<Post[]> => {
  const self = String(post.id)
  const picked = (post.relatedPosts ?? []).map(idOf).filter((id): id is string => Boolean(id) && id !== self)
  if (picked.length) return publishedInOrder([...new Set(picked)].slice(0, 3))

  const out: Post[] = []
  const add = (posts: Post[]) => {
    for (const p of posts) if (out.length < 3 && String(p.id) !== self && !out.some((o) => o.id === p.id)) out.push(p)
  }
  const topicId = idOf(Array.isArray(post.categories) ? post.categories[0] : null)
  // One more than needed, in case the post itself is among them.
  if (topicId) add(await published({ 'where[categories][in]': topicId }, 4))
  if (out.length < 3 && post.industry) add(await published({ 'where[industry][equals]': post.industry }, 4 + out.length))
  return out
}
