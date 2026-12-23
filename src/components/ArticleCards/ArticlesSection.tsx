import Link from 'next/link'
import React from 'react'

import { ArticleCards, type ArticleCardPost } from '.'

/**
 * A titled row of article cards: the Article grid block and the related
 * articles under a post. The heading sits on the left in the site's section
 * heading style, with an underlined "All articles" link to /posts on the right,
 * on the heading's baseline; on narrow phones the link wraps below. Draws
 * nothing when there are no articles.
 */
export const ArticlesSection: React.FC<{
  heading?: string | null
  intro?: string | null
  posts: ArticleCardPost[]
  showAllLink?: boolean | null
  className?: string
}> = ({ heading, intro, posts, showAllLink = true, className }) => {
  if (!posts.length) return null
  const title = heading?.trim() || 'Related articles'
  return (
    <section className={['ncx-articles', className].filter(Boolean).join(' ')}>
      <style>{css}</style>
      <div className="ar-head">
        <h2>{title}</h2>
        {showAllLink !== false ? (
          <Link className="ar-all" href="/posts">
            All articles
          </Link>
        ) : null}
      </div>
      {intro ? <p className="ar-intro">{intro}</p> : null}
      <ArticleCards posts={posts} headingLevel="h3" />
    </section>
  )
}

const css = `
  .ncx-articles{padding-block:56px 72px;font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
  .ncx-articles .ar-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px 24px;margin:0 0 28px}
  .ncx-articles h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:clamp(1.55rem,3.4vw,2.2rem);
    line-height:1.2;letter-spacing:-.02em;max-width:var(--ncx-heading-max);margin:0;color:var(--ncx-ink)}
  .ncx-articles .ar-all{font-family:var(--font-display),Arial,sans-serif;font-size:15px;font-weight:500;color:var(--ncx-link);
    text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
  .ncx-articles .ar-all:hover{text-decoration-thickness:2px}
  .ncx-articles .ar-all:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px;border-radius:2px}
  .ncx-articles .ar-intro{color:var(--ncx-muted);margin:-12px 0 28px;max-width:58ch;font-size:17px;line-height:1.6}
  @media(max-width:767px){.ncx-articles{padding-block:40px 48px}}
`
