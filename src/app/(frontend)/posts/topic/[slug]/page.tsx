import type { Metadata } from 'next'

import { renderTopicPage, topicPageMetadata } from './topicPage'

/** One topic's articles, page 1 (topicPage.tsx). Later pages are /posts/topic/[slug]/page/N. */
export const dynamic = 'force-dynamic'

type Args = { params: Promise<{ slug: string }> }

export default async function TopicPage({ params }: Args) {
  const { slug } = await params
  return renderTopicPage(slug)
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  return topicPageMetadata(slug)
}
