import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

/**
 * A customer as a photo card: the photograph, the sector over a headline, and
 * the challenge and the outcome in a line each.
 *
 * The same design as the company page's case cards (blocks/CompanyCaseCards),
 * drawn from customer records rather than typed into the page. Those two draw
 * the same thing from different sources and the values here are copied from
 * there; they are worth folding into one card once there is a page using both
 * to check it against.
 *
 * Every piece is optional, because a customer who is not named loses several
 * of them on the way out of the CMS. Without a photo the card draws one of
 * three brand gradients with the name on it, and without the challenge and
 * outcome pair it falls back to the customer's summary line.
 */

export type StoryCardItem = {
  id: string
  /** The small label over the headline, the sector here. */
  tag?: string | null
  /** The customer's name, drawn on the placeholder when there is no photo. */
  name: string
  title?: string | null
  challenge?: string | null
  outcome?: string | null
  photo?: { src: string; alt?: string; unoptimized?: boolean } | null
  photoAlt?: string | null
  /** Drawn in place of the pair when the record has no challenge or outcome. */
  fallback?: string | null
  /** Only for a customer with its own page. */
  href?: string | null
}

const PLACEHOLDERS = ['ncx-sc__photo--1', 'ncx-sc__photo--2', 'ncx-sc__photo--3']

export const StoryCard = ({
  item,
  index,
  challengeWord,
  outcomeWord,
  linkLabel = 'Read story',
}: {
  item: StoryCardItem
  index: number
  challengeWord: string
  outcomeWord: string
  linkLabel?: string
}) => {
  const { photo, challenge, outcome, href } = item
  const hasPair = Boolean(challenge || outcome)

  const inner = (
    <>
      <div className={`ncx-sc__photo${photo ? '' : ' ' + PLACEHOLDERS[index % PLACEHOLDERS.length]}`}>
        {photo ? (
          <Image
            src={photo.src}
            alt={item.photoAlt || photo.alt || ''}
            fill
            sizes="(max-width: 767px) 100vw, (max-width: 991px) 50vw, 33vw"
            unoptimized={photo.unoptimized}
          />
        ) : (
          <span className="ncx-sc__lockup">
            <span className="ncx-sc__dot" aria-hidden="true">
              <span />
            </span>
            <span className="ncx-sc__who">{item.name}</span>
          </span>
        )}
      </div>
      <div className="ncx-sc__body">
        {item.tag ? <span className="ncx-sc__tag">{item.tag}</span> : null}
        <h3 className="ncx-sc__title">{item.title || item.name}</h3>
        {hasPair ? (
          <>
            {challenge ? (
              <p className="ncx-sc__para">
                <b>{challengeWord}</b> {challenge}
              </p>
            ) : null}
            {outcome ? (
              <p className="ncx-sc__para">
                <b>{outcomeWord}</b> {outcome}
              </p>
            ) : null}
          </>
        ) : item.fallback ? (
          <p className="ncx-sc__para">{item.fallback}</p>
        ) : null}
        {href ? (
          <span className="ncx-sc__link">
            {linkLabel}
            <span className="ncx-sc__arrow" aria-hidden="true">
              {'→'}
            </span>
          </span>
        ) : null}
      </div>
    </>
  )

  if (!href) return <div className="ncx-sc">{inner}</div>
  return (
    <Link href={href} className="ncx-sc ncx-sc--link">
      {inner}
    </Link>
  )
}

/** The card's styles, for whatever wraps the cards. */
export const storyCardCss = `
        .ncx-sc{display:flex;flex-direction:column;height:100%;background:var(--ncx-white);
          border:1px solid var(--ncx-rule);border-radius:16px;overflow:hidden;
          text-decoration:none;color:inherit}
        .ncx-sc--link:hover{border-color:var(--ncx-hover-line)}
        .ncx-sc__photo{position:relative;aspect-ratio:16/10;display:flex;align-items:center;
          justify-content:center;overflow:hidden}
        .ncx-sc__photo img{object-fit:cover}
        .ncx-sc__photo--1{background:radial-gradient(ellipse at 22% 28%,rgba(255,255,255,0.20) 0%,transparent 50%),radial-gradient(ellipse at 80% 75%,rgba(198,40,40,0.40) 0%,transparent 55%),linear-gradient(135deg,var(--ncx-navy) 0%,var(--art-navy-2) 100%)}
        .ncx-sc__photo--2{background:radial-gradient(ellipse at 75% 25%,rgba(255,255,255,0.22) 0%,transparent 50%),radial-gradient(ellipse at 25% 80%,rgba(37,49,79,0.55) 0%,transparent 55%),linear-gradient(135deg,var(--art-slate-1) 0%,var(--art-slate-2) 100%)}
        .ncx-sc__photo--3{background:radial-gradient(ellipse at 25% 25%,rgba(255,255,255,0.18) 0%,transparent 50%),radial-gradient(ellipse at 78% 72%,rgba(26,32,53,0.55) 0%,transparent 55%),linear-gradient(135deg,var(--art-crimson-deep) 0%,var(--ncx-crimson) 100%)}
        .ncx-sc__lockup{display:flex;align-items:center;gap:10px;padding:0 18px}
        .ncx-sc__dot{width:26px;height:26px;border-radius:50%;background:var(--ncx-white);display:flex;
          align-items:center;justify-content:center;flex-shrink:0}
        .ncx-sc__dot span{width:9px;height:9px;border-radius:50%;background:var(--ncx-navy);display:block}
        .ncx-sc__who{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:17px;
          line-height:1.25;letter-spacing:-.01em;color:var(--ncx-on-navy)}
        .ncx-sc__body{display:flex;flex-direction:column;flex:1;padding:20px 22px}
        .ncx-sc__tag{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:11px;
          text-transform:uppercase;letter-spacing:.08em;color:var(--ncx-crimson-ink)}
        .ncx-sc__title{margin:8px 0 0;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:16.5px;line-height:1.35;color:var(--ncx-ink)}
        .ncx-sc__para{margin:10px 0 0;font-size:14px;line-height:1.6;color:var(--ncx-muted)}
        .ncx-sc__para b{font-family:var(--font-display),Arial,sans-serif;font-weight:600;color:var(--ncx-ink)}
        .ncx-sc__link{margin-top:auto;padding-top:14px;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:14px;color:var(--ncx-link)}
        .ncx-sc--link:hover .ncx-sc__link{text-decoration:underline}
        .ncx-sc__arrow{margin-left:6px}
`
