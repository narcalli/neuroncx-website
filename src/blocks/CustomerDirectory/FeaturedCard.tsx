import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import type { DirectoryRow } from './DirectoryList'
import { cardArtClass } from './StoryCard'

/**
 * The wide card over the photo cards in the directory's Featured and grid
 * layout: the card photo (or the card's colour, navy with Automatic), the
 * sector, a headline, up to three figures from the customer's Facts strip
 * that have a number in them, then the name and the link.
 *
 * The headline is the card headline, then the page's hero heading, then the
 * name; the name is not repeated under a headline that is the name. Without
 * figures it shows the outcome line, or the summary. A link only for a
 * customer with its own page. Styles: featuredCardCss.
 */
export const FeaturedCard: React.FC<{ row: DirectoryRow; linkLabel?: string }> = ({ row, linkLabel = 'Read the story' }) => {
  const headline = row.cardTitle || row.heroHeading || row.name
  const figures = (row.figures || []).filter((f) => /\d/.test(f.value)).slice(0, 3)
  const inner = (
    <>
      <span className={`ncx-fc__photo${row.photo ? '' : ' ncx-sc__photo ' + cardArtClass(row.cardColour, 0)}`}>
        {row.photo ? (
          <Image
            src={row.photo.src}
            alt={row.photoAlt || row.photo.alt || ''}
            fill
            sizes="(max-width: 960px) 100vw, 45vw"
            unoptimized={row.photo.unoptimized}
          />
        ) : (
          <span className="ncx-sc__lockup">
            <span className="ncx-sc__dot" aria-hidden="true">
              <span />
            </span>
            <span className="ncx-sc__who">{row.name}</span>
          </span>
        )}
      </span>
      <span className="ncx-fc__body">
        {row.sectors[0] ? <span className="ncx-fc__tag">{row.sectors[0].name}</span> : null}
        <span className="ncx-fc__title">{headline}</span>
        {figures.length ? (
          <span className="ncx-fc__figs">
            {figures.map((f, i) => (
              <span key={i}>
                <b>{f.value}</b>
                <small>{f.label}</small>
              </span>
            ))}
          </span>
        ) : (
          <span className="ncx-fc__summary">{row.cardOutcome || row.summary}</span>
        )}
        <span className="ncx-fc__foot">
          <span>{headline === row.name ? '' : row.name}</span>
          {row.href ? (
            <span className="ncx-fc__link">
              {linkLabel}
              <span aria-hidden="true">{'→'}</span>
            </span>
          ) : null}
        </span>
      </span>
    </>
  )
  return row.href ? (
    <Link href={row.href} className="ncx-fc ncx-fc--link">
      {inner}
    </Link>
  ) : (
    <div className="ncx-fc">{inner}</div>
  )
}

/** The featured customer among these rows: the first with Featured ticked, one with its own page before one without. */
export const pickFeatured = (rows: DirectoryRow[]): DirectoryRow | null =>
  rows.find((r) => r.featured && r.href) || rows.find((r) => r.featured) || null

/** The card's styles, for whatever wraps it, with storyCardCss (it uses the placeholder art). */
export const featuredCardCss = `
        .ncx-fc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);background:var(--ncx-white);
          border:1px solid var(--ncx-rule);border-radius:16px;overflow:hidden;text-decoration:none;color:inherit;margin:0 0 20px}
        .ncx-fc--link:hover{border-color:var(--ncx-hover-line)}
        .ncx-fc--link:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}
        .ncx-fc__photo{position:relative;min-height:320px;overflow:hidden;background:var(--ncx-rule-soft)}
        .ncx-fc__photo.ncx-sc__photo{aspect-ratio:auto;height:100%}
        .ncx-fc__photo img{object-fit:cover}
        /* A brand wash over a real photo, tying it to the same gradient
           language as the no-photo placeholder art (StoryCard's cardArtClass)
           without hiding the photo itself. Scoped off ncx-sc__photo so the
           placeholder's own gradient, which already carries this feel, never
           gets a second wash stacked on top of it. */
        .ncx-fc__photo:not(.ncx-sc__photo)::after{content:'';position:absolute;inset:0;
          background:linear-gradient(145deg,rgba(26,32,53,.38) 0%,transparent 48%),
            radial-gradient(ellipse at 88% 92%,rgba(198,40,40,.22) 0%,transparent 55%);
          pointer-events:none}
        .ncx-fc__body{display:flex;flex-direction:column;gap:14px;padding:36px 40px}
        .ncx-fc__tag{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:12px;
          text-transform:uppercase;letter-spacing:.08em;color:var(--ncx-crimson-ink)}
        .ncx-fc__title{font-family:var(--font-display),Arial,sans-serif;font-weight:700;font-size:clamp(24px,2.4vw,32px);
          line-height:1.2;letter-spacing:-.015em;color:var(--ncx-ink)}
        .ncx-fc__figs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:8px}
        .ncx-fc__figs > span{padding-top:12px;border-top:2px solid var(--ncx-rule-strong)}
        .ncx-fc__figs > span:nth-child(1){border-top-color:var(--ncx-crimson)}
        .ncx-fc__figs > span:nth-child(2){border-top-color:var(--ncx-teal)}
        .ncx-fc__figs b{display:block;font-family:var(--font-display),Arial,sans-serif;font-weight:700;font-size:26px;
          line-height:1.1;letter-spacing:-.01em;color:var(--ncx-ink);overflow-wrap:anywhere}
        .ncx-fc__figs small{display:block;margin-top:6px;font-size:13px;line-height:1.4;color:var(--ncx-muted)}
        .ncx-fc__summary{font-size:16px;line-height:1.6;color:var(--ncx-muted)}
        .ncx-fc__foot{margin-top:auto;padding-top:16px;display:flex;justify-content:space-between;align-items:center;
          gap:12px;font-size:14px;color:var(--ncx-muted)}
        .ncx-fc__link{display:inline-flex;align-items:center;gap:8px;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;color:var(--ncx-link)}
        .ncx-fc--link:hover .ncx-fc__link{text-decoration:underline}
        @media(max-width:960px){
          .ncx-fc{grid-template-columns:minmax(0,1fr)}
          .ncx-fc__photo{min-height:220px}
          .ncx-fc__photo.ncx-sc__photo{height:auto;aspect-ratio:16/10}
          .ncx-fc__body{padding:28px 24px}
        }
        @media(max-width:600px){
          .ncx-fc__figs{grid-template-columns:minmax(0,1fr);gap:14px}
        }
`
