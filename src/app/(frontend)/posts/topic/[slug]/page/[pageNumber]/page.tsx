import type { Metadata } from 'next'

import { renderTopicPage, topicPageMetadata } from '../../topicPage'

/** One topic's articles from page 2 on (topicPage.tsx). Page 1 redirects to /posts/topic/[slug]. */
export const dynamic = 'force-dynamic'

type Args = { params: Promise<{ slug: string; pageNumber: string }> }

export default async function TopicPageN({ params }: Args) {
  const { slug, pageNumber } = await params
  return renderTopicPage(slug, pageNumber)
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug, pageNumber } = await params
  return topicPageMetadata(slug, pageNumber)
}
