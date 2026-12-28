import type { Metadata } from 'next'
import Link from 'next/link'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'

import { ArticlesSection } from '@/components/ArticleCards/ArticlesSection'
import { topicOf } from '@/components/ArticleCards'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { ExpandingCardCtaBlock, LivePreviewListener } from '@/components/lazyClient'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import RichText from '@/components/RichText'
import { Toc } from '@/components/Toc'
import { ArticleHeader } from '@/heros/ArticleHeader'
import { readingMinutes, tidyArticle } from '@/utilities/articleContent'
import { relatedArticles } from '@/utilities/articles'
import { generateMeta } from '@/utilities/generateMeta'
import { getBySlug, CMS_TAG } from '@/utilities/cms'
import { getServerSideURL } from '@/utilities/getURL'
import { blogPosting, jsonLdHtml } from '@/utilities/jsonLd'
import { pickMedia, type MediaValue } from '@/utilities/media'
import { DEFAULT_LOGO_PATH, SITE_NAME, shareCard, shareCardTitle } from '@/utilities/siteDefaults'
import { getSiteSettings, siteFileUrl } from '@/utilities/siteSettings'
import { prepareStory } from '@/utilities/storyArticle'

export const dynamic = 'force-dynamic'

type Args = {
  params: Promise<{
    slug?: string
  }>
}

/**
 * An article, in the customer story page's layout: the header band (topic,
 * title, intro, date and reading time, with the cover beside them), the text beside its
 * "On this page" list (from its H2s, when it has two or more), the product
 * card for its topic, related articles and the navy closing band.
 */
export default async function Post({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const url = '/posts/' + decodedSlug
  const post = await queryPostBySlug({ slug: decodedSlug })

  if (!post) return <PayloadRedirects url={url} />

  const topic = topicOf(post)
  // Empty paragraphs dropped and bold lines as section headings (utilities/articleContent.ts), then anchors and the contents list.
  const body = tidyArticle(post.content)
  const article = prepareStory(body as never, ['article', 'product'])
  const minutes = readingMinutes(body)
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
    />
  )
  const withToc = article.outline.length > 1

  return (
    <article className="ncx-article">
      <style>{articleCss}</style>
      {posting ? <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(posting)} /> : null}
      <PayloadRedirects disableNotFound url={url} />
      {draft && <LivePreviewListener />}
      <ArticleHeader post={post} leading={crumbs} minutes={minutes} />

      {article.story ? (
        <section className="art-story" id="article">
          <div className={`art-grid ncx-container${withToc ? '' : ' is-single'}`}>
            {withToc ? <Toc items={article.outline} /> : null}
            <RichText className="art-text" data={article.story} enableGutter={false} />
          </div>
        </section>
      ) : null}

      {topic?.productPagePath ? (
        <section className="art-product ncx-container" aria-labelledby="product">
          <p className="art-eyebrow">Product</p>
          <h2 id="product">Explore the product</h2>
          <Link className="art-card" href={topic.productPagePath}>
            <span className="art-mark" aria-hidden="true">
              {topic.title.slice(0, 1)}
            </span>
            <span className="art-card-text">
              <b>{topic.title}</b>
              <span>{topic.description?.trim() || `How NeuronCx handles ${topic.title}.`}</span>
            </span>
            <span className="art-go" aria-hidden="true">
              &rarr;
            </span>
          </Link>
        </section>
      ) : null}

      <div className="ncx-container art-related">
        <ArticlesSection heading="Related articles" posts={related} showAllLink />
      </div>

      {/* The customer story page's closing band: the same words and button. */}
      <ExpandingCardCtaBlock
        blockType="expandingCardCta"
        headingLine1="See how this would work"
        headingLine2="for your team"
        ctaLabel="Book a 20-minute demo"
        ctaUrl="/contact"
        startShape="square"
      />
    </article>
  )
}

// The text beside its contents list, the product card, and the Toc's own classes (shared with customer stories).
const articleCss = `
  .ncx-article{font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
  .ncx-article .art-story{padding:clamp(56px,7vw,88px) 0 0}
  .ncx-article .art-grid{--toc-w:210px;display:grid;grid-template-columns:var(--toc-w) minmax(0,1fr);gap:clamp(40px,4vw,64px);align-items:start}
  .ncx-article .art-grid.is-single{grid-template-columns:minmax(0,1fr)}
  .ncx-article .art-text{max-width:720px;margin:0;font-size:17px;line-height:29px;color:var(--ncx-body)}
  .ncx-article .art-text :where(p,li){font-size:17px;line-height:29px}
  .ncx-article .art-text > :first-child{margin-top:0}
  .ncx-article .art-text [id]{scroll-margin-top:calc(var(--ncx-nav-offset) + 40px)}
  .ncx-article .art-text h2{margin:56px 0 16px;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
    font-size:clamp(24px,2.4vw,30px);line-height:1.2;letter-spacing:-.015em;color:var(--ncx-ink)}
  .ncx-article .art-text h3{font-family:var(--font-display),Arial,sans-serif;color:var(--ncx-ink)}
  .ncx-article .art-text a{color:var(--ncx-link);text-decoration:underline;text-underline-offset:3px}

  .ncx-cust__toc{position:sticky;top:calc(var(--ncx-nav-offset) + 40px)}
  .ncx-cust__toc p{margin:0 0 12px;font-family:var(--font-label),monospace;font-size:12px;line-height:1.4;letter-spacing:.06em;
    text-transform:uppercase;color:var(--ncx-muted)}
  .ncx-cust__toc ol{list-style:none;margin:0;padding:0;border-left:1px solid var(--ncx-rule)}
  .ncx-cust__toc a{display:block;padding:6px 0 6px 14px;margin-left:-1px;border-left:1px solid transparent;font-size:14px;
    line-height:1.4;color:var(--ncx-muted);text-decoration:none}
  .ncx-cust__toc a:hover{color:var(--ncx-ink);border-left-color:var(--ncx-hover-line)}
  .ncx-cust__toc a.on{color:var(--ncx-crimson-ink);font-weight:600;border-left:3px solid var(--ncx-crimson);margin-left:-2px;padding-left:13px}
  .ncx-cust__toc a:focus-visible,.ncx-cust__toc-mobile a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}
  .ncx-cust__toc-mobile{display:none;margin:0;padding:0 16px;background:var(--ncx-white);border:1px solid var(--ncx-rule);
    border-radius:var(--ncx-r-card)}
  .ncx-cust__toc-mobile summary{padding:14px 0;font-size:14px;font-weight:600;color:var(--ncx-ink);cursor:pointer}
  .ncx-cust__toc-mobile summary:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}
  .ncx-cust__toc-mobile ol{list-style:none;margin:0 0 10px;padding:0}
  .ncx-cust__toc-mobile a{display:block;padding:7px 0;font-size:14px;line-height:1.4;color:var(--ncx-muted);text-decoration:none}
  .ncx-cust__toc-mobile a.on{color:var(--ncx-crimson-ink);font-weight:600}

  .ncx-article .art-product{padding-top:clamp(56px,7vw,80px)}
  .ncx-article .art-eyebrow{margin:0 0 10px;font-size:12px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--ncx-crimson-ink)}
  .ncx-article .art-product h2{margin:0 0 24px;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
    font-size:clamp(26px,3vw,32px);line-height:1.19;letter-spacing:-.016em;color:var(--ncx-ink)}
  .ncx-article .art-card{display:flex;gap:14px;align-items:center;max-width:560px;padding:18px 20px;background:var(--ncx-white);
    border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-card);color:inherit;text-decoration:none;transition:border-color .15s ease}
  .ncx-article .art-card:hover{border-color:var(--ncx-rule-strong)}
  .ncx-article .art-card:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}
  .ncx-article .art-mark{flex:0 0 40px;height:40px;border-radius:8px;background:var(--ncx-cloud);display:grid;place-items:center;
    font-family:var(--font-display),Arial,sans-serif;font-weight:600;color:var(--ncx-ink)}
  .ncx-article .art-card-text b{display:block;font-family:var(--font-display),Arial,sans-serif;font-size:16px;color:var(--ncx-ink)}
  .ncx-article .art-card-text span{display:block;margin-top:3px;font-size:14px;line-height:1.5;color:var(--ncx-muted)}
  .ncx-article .art-go{margin-left:auto;color:var(--ncx-link);font-size:18px}
  .ncx-article .art-related{padding-bottom:clamp(40px,5vw,64px)}

  @media(max-width:960px){
    .ncx-article .art-grid{grid-template-columns:minmax(0,1fr);gap:28px}
    .ncx-cust__toc{display:none}
    .ncx-cust__toc-mobile{display:block}
  }
  @media(prefers-reduced-motion:reduce){.ncx-article .art-card{transition:none}}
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
