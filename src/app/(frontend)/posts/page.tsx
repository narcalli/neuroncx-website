import type { Metadata } from 'next'
import React from 'react'

import { loadPostsPage, PostsIndex, postsMetadata } from '@/components/PostsIndex'
import { topicsWithArticles } from '@/utilities/topics'

/** The blog index, page 1 (components/PostsIndex). Later pages are /posts/page/N. */
export const dynamic = 'force-dynamic'

export default async function PostsIndexPage() {
  const [posts, topics] = await Promise.all([loadPostsPage(1), topicsWithArticles()])
  return <PostsIndex page={1} posts={posts} topics={topics} />
}

export async function generateMetadata(): Promise<Metadata> {
  return postsMetadata(1)
}
