import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { articleDate, topicOf } from '@/components/ArticleCards'
import type { Post } from '@/payload-types'
import { pickMedia, type MediaValue } from '@/utilities/media'

/**
 * The header of every article, in the customer story page's look: a tinted
 * band with the breadcrumbs, then the cover image wide at 16:9 when there is
 * one, then the topic (a link to its topic page), the title, the intro (its
 * own, else the SEO description), the date and reading time, and the key
 * figures when they are filled in.
 */
export const ArticleHeader: React.FC<{ post: Post; leading?: React.ReactNode; minutes: number }> = ({
  post,
  leading,
  minutes,
}) => {
  const topic = topicOf(post)
  const date = articleDate(post.publishedAt)
  const cover = pickMedia(post.heroImage as MediaValue, 'xlarge')
  const intro = post.intro?.trim() || post.meta?.description?.trim()
  const figures = (post.keyFigures ?? []).filter((f) => f?.value?.trim() && f?.label?.trim()).slice(0, 3)

  return (
    <header className="ncx-article-head">
      <style>{css}</style>
      <div className="ah-bg" aria-hidden="true" data-loop="" />
      <div className="ah-inner ncx-container">
        {leading}
        <div className={`ah-main${cover ? ' has-cover' : ''}`}>
          {cover ? (
            <figure className="ah-cover">
              <Image
                src={cover.src}
                alt={cover.alt}
                width={cover.width || 1600}
                height={cover.height || 900}
                sizes="(max-width: 1024px) 100vw, 960px"
                priority
                unoptimized={cover.unoptimized}
              />
            </figure>
          ) : null}
          {topic?.slug ? (
            <Link className="ah-topic" href={`/posts/topic/${topic.slug}`}>
              {topic.title}
            </Link>
          ) : null}
          <h1>{post.title}</h1>
          {intro ? <p className="ah-intro">{intro}</p> : null}
          <p className="ah-meta">
            {date && post.publishedAt ? (
              <>
                <time dateTime={post.publishedAt}>{date}</time>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            <span>{minutes} min read</span>
          </p>
        </div>
        {figures.length ? (
          <ul className="ah-figures" aria-label="Key figures" style={{ '--figures': figures.length } as React.CSSProperties}>
            {figures.map((f, i) => (
              <li key={f.id || i}>
                <div className="ah-value">{f.value}</div>
                <p>{f.label}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </header>
  )
}

const css = `
  .ncx-article-head{position:relative;isolation:isolate;overflow-x:clip;background:var(--wash);padding:0 0 clamp(48px,6vw,64px);
    font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
  .ncx-article-head .ah-bg{position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none}
  .ncx-article-head .ah-bg::before{content:"";position:absolute;inset:-35%;
    background:radial-gradient(38% 46% at 18% 28%,var(--g1),transparent 66%),radial-gradient(44% 52% at 78% 16%,var(--g2),transparent 66%),
      radial-gradient(46% 54% at 62% 88%,var(--g3),transparent 66%),radial-gradient(42% 50% at 8% 86%,var(--g4),transparent 66%);
    animation:ncxArticleDrift 26s ease-in-out infinite alternate}
  @keyframes ncxArticleDrift{0%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(5%,-4%,0) scale(1.16) rotate(4deg)}
    100%{transform:translate3d(-4%,5%,0) scale(1.06) rotate(-3deg)}}
  @media(prefers-reduced-motion:reduce){.ncx-article-head .ah-bg::before{animation:none}}
  .ncx-article-head .ah-inner{position:relative;z-index:1;padding-block:calc(64px + clamp(44px,6vw,76px)) 0;
    --crumb-top:calc(28px - clamp(44px,6vw,76px))}
  .ncx-article-head .ncx-crumbs{margin-bottom:32px}
  .ncx-article-head .ah-main.has-cover{max-width:960px}
  .ncx-article-head .ah-cover{margin:0 0 36px;aspect-ratio:16/9;border-radius:var(--ncx-r-card);overflow:hidden;
    background:var(--ncx-white);border:1px solid var(--ncx-rule);box-shadow:var(--ncx-lift)}
  .ncx-article-head .ah-cover img{display:block;width:100%;height:100%;object-fit:cover}
  .ncx-article-head .ah-topic{display:inline-block;margin:0 0 18px;font-family:var(--font-label),monospace;font-size:13px;
    letter-spacing:.06em;text-transform:uppercase;color:var(--ncx-crimson-ink);text-decoration:none}
  .ncx-article-head .ah-topic:hover{text-decoration:underline;text-underline-offset:3px}
  .ncx-article-head h1{margin:0;max-width:24ch;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
    font-size:clamp(30px,3.4vw,46px);line-height:1.12;letter-spacing:-.022em;text-wrap:balance;color:var(--ncx-ink)}
  .ncx-article-head .ah-main.has-cover h1{max-width:none}
  .ncx-article-head .ah-intro{margin:24px 0 0;max-width:60ch;font-size:clamp(17px,1.5vw,20px);line-height:1.6;color:var(--ncx-muted)}
  .ncx-article-head .ah-meta{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0 0;font-size:15px;color:var(--ncx-muted)}
  .ncx-article-head a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px;border-radius:2px}
  .ncx-article-head .ah-figures{list-style:none;margin:clamp(40px,5vw,56px) 0 0;padding:0;display:grid;
    grid-template-columns:repeat(var(--figures),minmax(0,1fr));gap:40px}
  .ncx-article-head .ah-figures li{margin:0;padding:22px 0 0;border-top:2px solid var(--ncx-rule-strong)}
  .ncx-article-head .ah-figures li:nth-child(1){border-top-color:var(--ncx-crimson)}
  .ncx-article-head .ah-figures li:nth-child(2){border-top-color:var(--ncx-teal)}
  .ncx-article-head .ah-value{font-family:var(--font-display),Arial,sans-serif;font-weight:700;font-size:clamp(30px,3.4vw,44px);
    line-height:1.1;letter-spacing:-.02em;color:var(--ncx-ink);overflow-wrap:anywhere}
  .ncx-article-head .ah-figures p{margin:12px 0 0;font-size:16px;line-height:1.45;color:var(--ncx-muted)}
  @media(max-width:767px){.ncx-article-head .ah-figures{grid-template-columns:minmax(0,1fr);gap:28px}}
`
