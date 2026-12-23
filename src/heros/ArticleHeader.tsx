import Link from 'next/link'
import React from 'react'

import { articleDate, topicOf } from '@/components/ArticleCards'
import type { Post } from '@/payload-types'

/**
 * The header of an article with no hero image: light and compact, left
 * aligned to the page container. Breadcrumbs, the topic as a link to its topic
 * page, the title and the date, then a thin rule. Articles with a hero image
 * keep PostHero.
 */
export const ArticleHeader: React.FC<{ post: Post; leading?: React.ReactNode }> = ({ post, leading }) => {
  const topic = topicOf(post)
  const date = articleDate(post.publishedAt)
  return (
    <header className="ncx-article-head ncx-container">
      <style>{css}</style>
      {leading}
      {topic?.slug ? (
        <Link className="ah-topic" href={`/posts/topic/${topic.slug}`}>
          {topic.title}
        </Link>
      ) : null}
      <h1>{post.title}</h1>
      {date && post.publishedAt ? (
        <time className="ah-date" dateTime={post.publishedAt}>
          {date}
        </time>
      ) : null}
    </header>
  )
}

const css = `
  .ncx-article-head{display:flex;flex-direction:column;align-items:flex-start;padding-top:28px;font-family:var(--font-body),Arial,sans-serif}
  .ncx-article-head::after{content:'';align-self:stretch;margin-top:28px;border-bottom:1px solid var(--ncx-rule)}
  .ncx-article-head .ah-topic{margin:0 0 14px;font-family:var(--font-display),Arial,sans-serif;font-size:15px;font-weight:600;
    color:var(--ncx-link);text-decoration:none}
  .ncx-article-head .ah-topic:hover{text-decoration:underline;text-underline-offset:3px}
  .ncx-article-head .ah-topic:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px;border-radius:2px}
  .ncx-article-head h1{margin:0;max-width:900px;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
    font-size:clamp(30px,3.6vw,46px);line-height:1.15;letter-spacing:-.02em;color:var(--ncx-ink)}
  .ncx-article-head .ah-date{margin-top:16px;font-size:15px;color:var(--ncx-muted)}
`
