import type { Category, Post } from '@/payload-types'
import { CMS_TAG, getMany } from '@/utilities/cms'

/**
 * Article topics (the CMS categories collection) and how many published
 * articles each has. A topic page exists only with at least one article; it
 * is indexed and in content-sitemap.xml only with TOPIC_INDEX_MIN or more.
 * Topics keep the order they were created in, which editors control.
 */

export const TOPIC_INDEX_MIN = 3

export type TopicWithCount = Category & { count: number }

const idOf = (v: unknown): string | null =>
  typeof v === 'string' ? v : v && typeof v === 'object' && 'id' in v ? String((v as { id: unknown }).id) : null

/** Each topic with its number of published articles, in the topics' own order. */
export const countTopics = (topics: Category[], posts: Pick<Post, 'categories'>[]): TopicWithCount[] => {
  const counts = new Map<string, number>()
  for (const post of posts) {
    const id = idOf(Array.isArray(post.categories) ? post.categories[0] : null)
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return topics.map((t) => ({ ...t, count: counts.get(String(t.id)) ?? 0 }))
}

/** The topics with an index page worth listing in the sitemap. */
export const indexableTopics = (topics: TopicWithCount[]): TopicWithCount[] =>
  topics.filter((t) => t.count >= TOPIC_INDEX_MIN && Boolean(t.slug))

const TAGS = { tags: [CMS_TAG, 'posts'] }

export const loadTopics = (): Promise<Category[]> =>
  getMany<Category>('categories', { limit: 100, depth: 0, sort: 'createdAt' }, TAGS)

/** Every published article's topic, and nothing else, for counting. */
export const loadPublishedTopicIds = (): Promise<Pick<Post, 'categories'>[]> =>
  getMany<Pick<Post, 'categories'>>(
    'posts',
    { 'where[_status][equals]': 'published', limit: 1000, depth: 0, 'select[categories]': 'true' },
    TAGS,
  )

/** The topics with at least one published article, for the topic row. */
export const topicsWithArticles = async (): Promise<TopicWithCount[]> => {
  const [topics, posts] = await Promise.all([loadTopics(), loadPublishedTopicIds()])
  return countTopics(topics, posts).filter((t) => t.count > 0 && Boolean(t.slug))
}
