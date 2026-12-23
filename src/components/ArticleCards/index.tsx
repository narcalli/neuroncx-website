import Link from 'next/link'
import React from 'react'

import type { Category, Post } from '@/payload-types'

/**
 * The one article card list: /posts, the topic pages, the Article grid block
 * and the related articles under a post. One white panel with 1px dividers,
 * three cards a row on desktop, two on tablet, one on phones. An incomplete
 * last row stretches to fill the width (two cards share it, one takes it all),
 * so there is never an empty cell. A card that spans the whole row on desktop
 * lays out side by side: topic, date and title on the left, the description on
 * the right.
 */

export type ArticleCardPost = Pick<
  Post,
  'id' | 'title' | 'slug' | 'publishedAt' | 'categories' | 'meta'
>

/** The post's topic, when it came populated. */
export const topicOf = (post: Pick<Post, 'categories'>): Category | null => {
  const first = Array.isArray(post.categories) ? post.categories[0] : null
  return first && typeof first === 'object' ? first : null
}

/** 17 Sept 2026, read in India, where dates are picked. */
export const articleDate = (iso: string | null | undefined): string | null => {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

/**
 * How each card spans, so the last row has no empty cells. Desktop has six
 * columns (a card spans two); tablet two (a card spans one).
 */
export const spansFor = (
  count: number,
): { desktop: 'third' | 'half' | 'full'; tablet: 'half' | 'full' }[] =>
  Array.from({ length: count }, (_, i) => {
    const desktopLeft = count % 3
    const lastRowStart = count - desktopLeft
    const desktop =
      desktopLeft && i >= lastRowStart ? (desktopLeft === 1 ? 'full' : 'half') : 'third'
    const tablet = count % 2 === 1 && i === count - 1 ? 'full' : 'half'
    return { desktop, tablet }
  })

export const ArticleCards: React.FC<{
  posts: ArticleCardPost[]
  /** h2 where the cards are the page's main list, h3 under a "Related articles" heading. */
  headingLevel?: 'h2' | 'h3'
}> = ({ posts, headingLevel = 'h2' }) => {
  if (!posts.length) return null
  const Heading = headingLevel
  const spans = spansFor(posts.length)

  return (
    <>
      <style>{css}</style>
      <ul className="ncx-article-cards">
        {posts.map((post, i) => {
          const topic = topicOf(post)
          const date = articleDate(post.publishedAt)
          const description = post.meta?.description?.trim()
          return (
            <li key={post.id} data-d={spans[i].desktop} data-t={spans[i].tablet}>
              <Link className="ac-card" href={`/posts/${post.slug}`}>
                <div className="ac-head">
                  {topic || date ? (
                    <div className="ac-meta">
                      {topic ? <span className="ac-topic">{topic.title}</span> : null}
                      {date ? <span className="ac-date">{date}</span> : null}
                    </div>
                  ) : null}
                  <Heading className="ac-title">{post.title}</Heading>
                </div>
                {description ? <p className="ac-desc">{description}</p> : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

const css = `
  .ncx-article-cards{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:1px;
    background:var(--ncx-rule);border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-card);overflow:hidden}
  .ncx-article-cards > li{grid-column:span 2;display:flex;min-width:0}
  .ncx-article-cards > li[data-d="half"]{grid-column:span 3}
  .ncx-article-cards > li[data-d="full"]{grid-column:1 / -1}
  .ncx-article-cards .ac-card{flex:1;display:flex;flex-direction:column;gap:12px;padding:28px 26px;background:var(--ncx-white);
    color:inherit;text-decoration:none;font-family:var(--font-body),Arial,sans-serif;transition:background .15s ease}
  .ncx-article-cards .ac-card:hover{background:var(--ncx-cloud)}
  .ncx-article-cards .ac-card:hover .ac-title{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
  .ncx-article-cards .ac-card:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:-2px}
  .ncx-article-cards .ac-head{display:flex;flex-direction:column;gap:12px;min-width:0}
  .ncx-article-cards .ac-meta{display:flex;flex-wrap:wrap;gap:4px 12px;font-family:var(--font-display),Arial,sans-serif;font-size:13px;line-height:1.4}
  .ncx-article-cards .ac-topic{font-weight:600;color:var(--ncx-ink)}
  .ncx-article-cards .ac-date{color:var(--ncx-muted)}
  .ncx-article-cards .ac-title{margin:0;font-family:var(--font-display),Arial,sans-serif;font-weight:500;font-size:20px;line-height:27px;
    letter-spacing:-.015em;color:var(--ncx-ink)}
  .ncx-article-cards .ac-desc{margin:0;font-size:16px;line-height:25px;color:var(--ncx-muted)}
  @media(min-width:1024px){
    .ncx-article-cards > li[data-d="full"] .ac-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px 48px;align-items:start}
  }
  @media(min-width:768px) and (max-width:1023px){
    .ncx-article-cards{grid-template-columns:repeat(2,minmax(0,1fr))}
    .ncx-article-cards > li,.ncx-article-cards > li[data-d]{grid-column:span 1}
    .ncx-article-cards > li[data-t="full"]{grid-column:1 / -1}
  }
  @media(max-width:767px){
    .ncx-article-cards{grid-template-columns:minmax(0,1fr)}
    .ncx-article-cards > li,.ncx-article-cards > li[data-d]{grid-column:auto}
    .ncx-article-cards .ac-card{padding:24px 20px}
  }
  @media(prefers-reduced-motion:reduce){.ncx-article-cards .ac-card{transition:none}}
`
