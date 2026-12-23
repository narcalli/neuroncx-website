import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'

import { ArticleCards } from '@/components/ArticleCards'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import type { Post } from '@/payload-types'
import { CMS_TAG, getPaginated } from '@/utilities/cms'
import { generateMeta } from '@/utilities/generateMeta'

/**
 * The blog index: /posts is page 1 and /posts/page/N the later pages, one
 * template for both. /posts/page/1 redirects to /posts (redirects.ts), so the
 * first page has one address, and the page links here are real links that
 * never point at /posts/page/1.
 */

export const POSTS_PER_PAGE = 12

/** A page of the index: /posts for the first, /posts/page/N for the rest. */
export const postsPageHref = (page: number): string =>
  page <= 1 ? '/posts' : `/posts/page/${page}`

export const loadPostsPage = (page: number) =>
  getPaginated<Post>(
    'posts',
    {
      depth: 1,
      limit: POSTS_PER_PAGE,
      page,
      sort: '-publishedAt',
      'where[_status][equals]': 'published',
    },
    { tags: [CMS_TAG, 'posts'] },
  )

const BLOG_TITLE = 'Blog: Conversational AI and WhatsApp Flows | NeuronCx'
const BLOG_DESCRIPTION =
  'Articles and guides from the NeuronCx team on WhatsApp Flows, chatbots and AI agents on WhatsApp, for healthcare, higher education and retail.'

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

/** Previous, every page number and next, as links. Nothing when there is one page. */
const PostsPagination: React.FC<{ page: number; totalPages: number }> = ({ page, totalPages }) => {
  if (totalPages <= 1) return null
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
  return (
    <nav className="pager" aria-label="Blog pages">
      {page > 1 ? (
        <Link className="pager-step" href={postsPageHref(page - 1)} rel="prev">
          Previous
        </Link>
      ) : null}
      {pages.map((n) =>
        n === page ? (
          <span key={n} className="pager-num is-current" aria-current="page">
            {n}
          </span>
        ) : (
          <Link key={n} className="pager-num" href={postsPageHref(n)}>
            {n}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link className="pager-step" href={postsPageHref(page + 1)} rel="next">
          Next
        </Link>
      ) : null}
    </nav>
  )
}

export const PostsIndex: React.FC<{
  page: number
  posts: Awaited<ReturnType<typeof loadPostsPage>>
}> = ({ page, posts }) => (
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
          color:var(--ncx-muted);margin:18px 0 44px;max-width:58ch;font-size:18px;line-height:1.6}
        .ncx-posts-index .pager{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:48px}
        .ncx-posts-index .pager-num,.ncx-posts-index .pager-step{
          min-width:40px;height:40px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;
          border:1px solid var(--ncx-rule);border-radius:8px;background:var(--ncx-white);
          font-family:var(--font-display),Arial,sans-serif;font-size:14px;color:var(--ncx-ink);text-decoration:none}
        .ncx-posts-index a.pager-num:hover,.ncx-posts-index .pager-step:hover{border-color:var(--ncx-rule-strong)}
        .ncx-posts-index .pager .is-current{background:var(--ncx-navy);border-color:var(--ncx-navy);color:var(--ncx-on-navy)}
        .ncx-posts-index .pager a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}
        @media(max-width:900px){
          .ncx-posts-index{padding-bottom:64px}
        }
      `}</style>

    <div className="ncx-container">
      <Breadcrumbs
        items={
          page <= 1
            ? [{ label: 'Home', href: '/' }, { label: 'Blog' }]
            : [
                { label: 'Home', href: '/' },
                { label: 'Blog', href: '/posts' },
                { label: `Page ${page}` },
              ]
        }
      />
      <p className="eyebrow">{page <= 1 ? 'Blog' : `Blog, page ${page}`}</p>
      <h1>Articles and guides</h1>
      <p className="lede">
        Practical guides to WhatsApp Flows, chatbots and AI agents on WhatsApp, for healthcare,
        higher education and retail.
      </p>

      <ArticleCards posts={posts.docs} headingLevel="h2" />

      <PostsPagination page={page} totalPages={posts.totalPages} />
    </div>
  </article>
)
