import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'

import { ArticleCards } from '@/components/ArticleCards'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import type { Category, Post } from '@/payload-types'
import { CMS_TAG, getPaginated } from '@/utilities/cms'
import { generateMeta } from '@/utilities/generateMeta'
import { TOPIC_INDEX_MIN, type TopicWithCount } from '@/utilities/topics'

/**
 * The article index, one template for every list: /posts and /posts/page/N,
 * and each topic's /posts/topic/[slug] and /posts/topic/[slug]/page/N. Page 1
 * has one address (the /page/1 forms redirect to it), and the page links are
 * real links that never point at a /page/1. A row of topic links sits between
 * the intro and the cards.
 */

export const POSTS_PER_PAGE = 12

/** The list's own address: /posts, or the topic's page. */
const baseOf = (topic?: Pick<Category, 'slug'> | null): string =>
  topic?.slug ? `/posts/topic/${topic.slug}` : '/posts'

/** A page of a list: its base for the first, base/page/N for the rest. */
export const postsPageHref = (page: number, topic?: Pick<Category, 'slug'> | null): string =>
  page <= 1 ? baseOf(topic) : `${baseOf(topic)}/page/${page}`

export const loadPostsPage = (page: number, topicId?: string | null) =>
  getPaginated<Post>(
    'posts',
    {
      depth: 1,
      limit: POSTS_PER_PAGE,
      page,
      sort: '-publishedAt',
      'where[_status][equals]': 'published',
      ...(topicId ? { 'where[categories][in]': topicId } : {}),
    },
    { tags: [CMS_TAG, 'posts'] },
  )

const BLOG_TITLE = 'Articles on CRM, CX and AI Agents | NeuronCx'
const BLOG_DESCRIPTION =
  'Articles on CRM, omnichannel CX, AI agents, agentic workflows and episodic engagements, with topics to help you find what applies to your team and industry.'
const BLOG_INTRO = 'Articles on CRM, omnichannel CX, AI agents, agentic workflows and episodic engagements.'

/** A topic's intro and search description: its own, or a plain line. */
export const topicIntro = (topic: Pick<Category, 'title' | 'description'>): string =>
  topic.description?.trim() || `Articles on ${topic.title} from NeuronCx.`

/** Each page's title, description and canonical, through generateMeta like every other page. */
export const postsMetadata = (page: number): Promise<Metadata> =>
  generateMeta({
    doc: {
      title: 'Blog',
      slug: 'posts',
      meta:
        page <= 1
          ? { title: BLOG_TITLE, description: BLOG_DESCRIPTION }
          : {
              title: `Blog, page ${page} | NeuronCx`,
              description: `Page ${page} of the articles and guides from the NeuronCx team on WhatsApp Flows, chatbots and AI agents on WhatsApp.`,
            },
    },
    path: postsPageHref(page),
  })

/**
 * A topic page's metadata. Self-canonical; with fewer than TOPIC_INDEX_MIN
 * published articles it is noindex, follow (and left out of the sitemap).
 */
export const topicMetadata = (topic: Category, page: number, articleCount: number): Promise<Metadata> =>
  generateMeta({
    doc: {
      title: topic.title,
      slug: topic.slug,
      meta: {
        title: page <= 1 ? `${topic.title} Articles | NeuronCx` : `${topic.title} Articles, page ${page} | NeuronCx`,
        description: topicIntro(topic),
        noIndex: articleCount < TOPIC_INDEX_MIN,
      },
    },
    path: postsPageHref(page, topic),
  })

/** Previous, every page number and next, as links. Nothing when there is one page. */
const PostsPagination: React.FC<{ page: number; totalPages: number; topic?: Category | null }> = ({
  page,
  totalPages,
  topic,
}) => {
  if (totalPages <= 1) return null
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
  return (
    <nav className="pager" aria-label="Blog pages">
      {page > 1 ? (
        <Link className="pager-step" href={postsPageHref(page - 1, topic)} rel="prev">
          Previous
        </Link>
      ) : null}
      {pages.map((n) =>
        n === page ? (
          <span key={n} className="pager-num is-current" aria-current="page">
            {n}
          </span>
        ) : (
          <Link key={n} className="pager-num" href={postsPageHref(n, topic)}>
            {n}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link className="pager-step" href={postsPageHref(page + 1, topic)} rel="next">
          Next
        </Link>
      ) : null}
    </nav>
  )
}

/** All, then each topic with an article, as real links; the current one is marked. */
const TopicRow: React.FC<{ topics: TopicWithCount[]; current?: Category | null }> = ({ topics, current }) => {
  if (!topics.length) return null
  const items = [{ key: 'all', label: 'All', href: '/posts', on: !current }].concat(
    topics.map((t) => ({ key: String(t.id), label: t.title, href: `/posts/topic/${t.slug}`, on: current?.id === t.id })),
  )
  return (
    <nav className="topics" aria-label="Filter articles by topic">
      <ul>
        {items.map((item) => (
          <li key={item.key}>
            <Link href={item.href} aria-current={item.on ? 'page' : undefined}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

const crumbsFor = (page: number, topic?: Category | null) => {
  const home = { label: 'Home', href: '/' }
  if (!topic) {
    return page <= 1 ? [home, { label: 'Blog' }] : [home, { label: 'Blog', href: '/posts' }, { label: `Page ${page}` }]
  }
  const blog = { label: 'Blog', href: '/posts' }
  return page <= 1
    ? [home, blog, { label: topic.title }]
    : [home, blog, { label: topic.title, href: postsPageHref(1, topic) }, { label: `Page ${page}` }]
}

export const PostsIndex: React.FC<{
  page: number
  posts: Awaited<ReturnType<typeof loadPostsPage>>
  /** The topic row: every topic with at least one published article. */
  topics?: TopicWithCount[]
  /** Set on a topic page. */
  topic?: Category | null
}> = ({ page, posts, topics = [], topic }) => (
  <article className="ncx-posts-index">
    <style>{`
        .ncx-posts-index{
          padding:calc(64px + 28px) 0 88px;
          font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
        .ncx-posts-index .eyebrow{
          font-family:var(--font-display),Arial,sans-serif;font-size:13px;font-weight:600;
          letter-spacing:.08em;text-transform:uppercase;color:var(--ncx-crimson-ink);margin:0 0 12px}
        .ncx-posts-index h1{
          font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:clamp(34px,4.4vw,52px);line-height:1.08;letter-spacing:-.025em;
          color:var(--ncx-ink);margin:0;max-width:var(--ncx-heading-max)}
        .ncx-posts-index .lede{
          color:var(--ncx-muted);margin:18px 0 32px;max-width:58ch;font-size:18px;line-height:1.6}
        .ncx-posts-index .topics{margin:0 0 32px;border-bottom:1px solid var(--ncx-rule)}
        .ncx-posts-index .topics ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;column-gap:28px}
        .ncx-posts-index .topics a{display:inline-flex;align-items:center;min-height:44px;margin-bottom:-1px;
          border-bottom:2px solid transparent;font-family:var(--font-display),Arial,sans-serif;font-size:15px;
          color:var(--ncx-muted);text-decoration:none}
        .ncx-posts-index .topics a:hover{color:var(--ncx-ink)}
        .ncx-posts-index .topics a[aria-current="page"]{color:var(--ncx-ink);border-bottom-color:var(--ncx-crimson)}
        .ncx-posts-index .topics a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px;border-radius:2px}
        .ncx-posts-index .pager{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:48px}
        .ncx-posts-index .pager-num,.ncx-posts-index .pager-step{
          min-width:40px;height:40px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;
          border:1px solid var(--ncx-rule);border-radius:8px;background:var(--ncx-white);
          font-family:var(--font-display),Arial,sans-serif;font-size:14px;color:var(--ncx-ink);text-decoration:none}
        .ncx-posts-index a.pager-num:hover,.ncx-posts-index .pager-step:hover{border-color:var(--ncx-rule-strong)}
        .ncx-posts-index .pager .is-current{background:var(--ncx-navy);border-color:var(--ncx-navy);color:var(--ncx-on-navy)}
        .ncx-posts-index .pager a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}
        @media(max-width:767px){
          .ncx-posts-index{padding-bottom:64px}
          .ncx-posts-index .topics ul{column-gap:20px}
        }
      `}</style>

    <div className="ncx-container">
      <Breadcrumbs items={crumbsFor(page, topic)} />
      <p className="eyebrow">{page <= 1 ? 'Blog' : `Blog, page ${page}`}</p>
      <h1>{topic ? `${topic.title} articles` : 'Articles and guides'}</h1>
      <p className="lede">{topic ? topicIntro(topic) : BLOG_INTRO}</p>

      <TopicRow topics={topics} current={topic} />

      <ArticleCards posts={posts.docs} headingLevel="h2" />

      <PostsPagination page={page} totalPages={posts.totalPages} topic={topic} />
    </div>
  </article>
)
