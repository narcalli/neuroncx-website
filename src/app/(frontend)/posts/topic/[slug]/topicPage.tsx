import type { Metadata } from 'next'
import { permanentRedirect } from 'next/navigation'
import { cache } from 'react'
import React from 'react'

import { loadPostsPage, PostsIndex, postsPageHref, topicMetadata } from '@/components/PostsIndex'
import type { Category } from '@/payload-types'
import { CMS_TAG, getBySlug, notFoundUnlessCmsDown } from '@/utilities/cms'
import { topicsWithArticles } from '@/utilities/topics'

/**
 * A topic's article list, shared by /posts/topic/[slug] (page 1) and
 * /posts/topic/[slug]/page/N. Not found for an unknown topic, one with no
 * published articles, or a page past the last.
 */

const loadTopic = cache((slug: string) => getBySlug<Category>('categories', slug, { depth: 0, tags: [CMS_TAG, 'posts'] }))

/** A whole page number of 1 or more, or null. */
export const pageOf = (value: string | undefined): number | null =>
  value === undefined ? 1 : /^[1-9]\d*$/.test(value) ? Number(value) : null

const load = cache(async (slug: string, page: number) => {
  const topic = await loadTopic(decodeURIComponent(slug))
  if (!topic) return null
  const posts = await loadPostsPage(page, String(topic.id))
  return { topic, posts }
})

export const renderTopicPage = async (slug: string, pageParam?: string) => {
  const page = pageOf(pageParam)
  if (page === null) notFoundUnlessCmsDown()
  const found = await load(slug, page)
  if (!found) notFoundUnlessCmsDown()
  const { topic, posts } = found
  if (pageParam !== undefined && page === 1) permanentRedirect(postsPageHref(1, topic))
  // No published articles, or a page past the last: not found, unless the CMS did not answer.
  if (!posts.totalDocs || !posts.docs.length || page > posts.totalPages) notFoundUnlessCmsDown()
  const topics = await topicsWithArticles()
  return <PostsIndex page={page} posts={posts} topics={topics} topic={topic} />
}

export const topicPageMetadata = async (slug: string, pageParam?: string): Promise<Metadata> => {
  const page = pageOf(pageParam) ?? 1
  const found = await load(slug, page)
  // A page that will be not found keeps the not-found page's own metadata.
  if (!found || !found.posts.totalDocs || page > found.posts.totalPages) return {}
  return topicMetadata(found.topic, page, found.posts.totalDocs)
}
