import React from 'react'

import { ArticlesSection } from '@/components/ArticleCards/ArticlesSection'
import type { ArticleGridBlock as ArticleGridProps } from '@/payload-types'
import { gridArticles } from '@/utilities/articles'

/**
 * Article grid (neuroncx-cms src/blocks/ArticleGrid): the latest articles,
 * those on one topic or for one industry, or up to three picked by hand, in
 * the shared article cards. With nothing to show it returns null, so no
 * heading, link or space is left behind (BlockWrapper collapses).
 */
export const ArticleGridBlock: React.FC<ArticleGridProps> = async ({
  heading,
  intro,
  populateBy,
  topic,
  industry,
  selectedPosts,
  limit,
  showAllLink,
}) => {
  const posts = await gridArticles({ populateBy, topic, industry, selectedPosts, limit })
  if (!posts.length) return null
  return (
    <div className="ncx-container">
      <ArticlesSection heading={heading} intro={intro} posts={posts} showAllLink={showAllLink} />
    </div>
  )
}
