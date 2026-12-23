import type { Metadata } from 'next'

import Link from 'next/link'

import { ArticlesSection } from '@/components/ArticleCards/ArticlesSection'
import { topicOf } from '@/components/ArticleCards'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import RichText from '@/components/RichText'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { ArticleHeader } from '@/heros/ArticleHeader'
import { PostHero } from '@/heros/PostHero'
import { relatedArticles } from '@/utilities/articles'
import { generateMeta } from '@/utilities/generateMeta'
import { getBySlug, CMS_TAG } from '@/utilities/cms'
import { getServerSideURL } from '@/utilities/getURL'
import { blogPosting, jsonLdHtml } from '@/utilities/jsonLd'
import { pickMedia, type MediaValue } from '@/utilities/media'
import { DEFAULT_LOGO_PATH, SITE_NAME, shareCard, shareCardTitle } from '@/utilities/siteDefaults'
import { getSiteSettings, siteFileUrl } from '@/utilities/siteSettings'
import { LivePreviewListener } from '@/components/lazyClient'

export const dynamic = 'force-dynamic'

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function Post({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const url = '/posts/' + decodedSlug
  const post = await queryPostBySlug({ slug: decodedSlug })

  if (!post) return <PayloadRedirects url={url} />

  const hasHeroImage = Boolean(post.heroImage && typeof post.heroImage === 'object')
  const topic = topicOf(post)
  // Hand-picked first, else the same topic, then the same industry (utilities/articles.ts).
  const related = await relatedArticles(post)
  // The post for search engines (utilities/jsonLd.ts); left out until the site's address is set. Its image is
  // the post's own, or else its share card (the one social previews show), so every post has one.
  const settings = await getSiteSettings()
  const posting = blogPosting({
    siteUrl: getServerSideURL(),
    path: url,
    headline: post.title,
    description: post.meta?.description,
    image: pickMedia((post.meta?.image || post.heroImage) as MediaValue)?.src || shareCard(post.title)?.url,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    authors: (post.populatedAuthors || []).map((a: { name?: string | null }) => a?.name),
    organization: {
      name: settings.siteName || SITE_NAME,
      logo: siteFileUrl(settings.organisation?.logo) || DEFAULT_LOGO_PATH,
    },
  })
  // Home, Blog, this post: visible under the header and as BreadcrumbList data. The title without a brand suffix.
  const crumbs = (
    <Breadcrumbs
      items={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/posts' }, { label: shareCardTitle(post.title) }]}
      onDark={hasHeroImage}
    />
  )

  return (
    <article className="ncx-article pt-16 pb-16">
      <style>{articleCss}</style>
      {posting ? <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(posting)} /> : null}
      <PayloadRedirects disableNotFound url={url} />
      {draft && <LivePreviewListener />}
      {/* With a hero image, the full hero as before; without one, a compact light header. */}
      {hasHeroImage ? <PostHero post={post} leading={crumbs} /> : <ArticleHeader post={post} leading={crumbs} />}
      <div className="ncx-container ncx-article-body">
        <RichText className="ncx-article-text" data={post.content} enableGutter={false} />
        {topic?.productPagePath ? (
          <Link className="ncx-article-explore" href={topic.productPagePath}>
            Explore {topic.title}
          </Link>
        ) : null}
        <ArticlesSection heading="Related articles" posts={related} showAllLink />
      </div>
    </article>
  )
}

// The body at a reading width, left aligned under the header.
const articleCss = `
  .ncx-article .ncx-article-body{padding-top:36px}
  .ncx-article .ncx-article-body .ncx-article-text{max-width:720px;margin:0;font-size:17px;line-height:29px;color:var(--ncx-body)}
  .ncx-article .ncx-article-body .ncx-article-text :where(p,li){font-size:17px;line-height:29px}
  .ncx-article .ncx-article-body .ncx-article-text h2{margin:48px 0 14px;font-family:var(--font-display),Arial,sans-serif;
    font-weight:600;font-size:26px;line-height:1.25;letter-spacing:-.015em;color:var(--ncx-ink)}
  .ncx-article .ncx-article-body .ncx-article-text a{color:var(--ncx-link);text-decoration:underline;text-underline-offset:3px}
  .ncx-article .ncx-article-explore{display:inline-flex;align-items:center;min-height:48px;margin-top:40px;padding:0 24px;
    border-radius:8px;background:var(--ncx-navy);color:var(--ncx-on-navy);font-family:var(--font-display),Arial,sans-serif;
    font-weight:600;font-size:15px;text-decoration:none}
  .ncx-article .ncx-article-explore:hover{background:var(--ncx-navy-tint)}
  .ncx-article .ncx-article-explore:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}
`

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const post = await queryPostBySlug({ slug: decodedSlug })
  return generateMeta({ doc: post as any, path: `/posts/${decodedSlug}` })
}

const queryPostBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()
  return getBySlug<any>('posts', slug, {
    draft,
    depth: 2,
    // posts too: editing a topic refreshes the topic name and link shown here.
    tags: [CMS_TAG, 'posts', `post-${slug}`],
  })
})