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
 * of them on the way out of the CMS. Without a photo the card draws a brand
 * gradient with the name on it (the customer's Card colour, or with Automatic
 * one of three in turn), and without the challenge and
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
  /** The placeholder's colour, picked on the customer (Card colour); auto takes one by position. */
  art?: CardArt | null
}

export type CardArt = 'auto' | 'navy' | 'slate' | 'crimson' | 'teal' | 'navyTeal' | 'ocean' | 'wash' | 'crimsonNavy'

const ART_CLASS: Record<Exclude<CardArt, 'auto'>, string> = {
  navy: 'ncx-sc__photo--1',
  slate: 'ncx-sc__photo--2',
  crimson: 'ncx-sc__photo--3',
  teal: 'ncx-sc__photo--teal',
  navyTeal: 'ncx-sc__photo--navy-teal',
  ocean: 'ncx-sc__photo--ocean',
  wash: 'ncx-sc__photo--wash',
  crimsonNavy: 'ncx-sc__photo--crimson-navy',
}

const PLACEHOLDERS = ['ncx-sc__photo--1', 'ncx-sc__photo--2', 'ncx-sc__photo--3']

/**
 * The placeholder class for a card with no photo: the colour picked on the
 * customer, or with Automatic one of the first three in turn by position.
 */
export const cardArtClass = (art: CardArt | null | undefined, index: number): string =>
  art && art !== 'auto' ? ART_CLASS[art] : PLACEHOLDERS[index % PLACEHOLDERS.length]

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
      <div className={`ncx-sc__photo${photo ? '' : ' ' + cardArtClass(item.art, index)}`}>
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
        .ncx-sc__photo--teal{background:radial-gradient(ellipse at 25% 25%,rgba(255,255,255,0.18) 0%,transparent 50%),radial-gradient(ellipse at 78% 75%,rgba(79,178,187,0.45) 0%,transparent 55%),linear-gradient(135deg,var(--art-teal-deep) 0%,var(--ncx-teal) 100%)}
        .ncx-sc__photo--navy-teal{background:radial-gradient(ellipse at 22% 28%,rgba(255,255,255,0.18) 0%,transparent 50%),radial-gradient(ellipse at 80% 75%,rgba(79,178,187,0.35) 0%,transparent 55%),linear-gradient(135deg,var(--ncx-navy) 0%,var(--ncx-teal) 100%)}
        .ncx-sc__photo--ocean{background:radial-gradient(ellipse at 75% 25%,rgba(255,255,255,0.20) 0%,transparent 50%),radial-gradient(ellipse at 25% 80%,rgba(26,32,53,0.50) 0%,transparent 55%),linear-gradient(135deg,var(--ncx-navy) 0%,var(--art-ocean) 100%)}
        .ncx-sc__photo--crimson-navy{background:radial-gradient(ellipse at 25% 25%,rgba(255,255,255,0.18) 0%,transparent 50%),linear-gradient(135deg,var(--ncx-crimson) 0%,var(--ncx-navy) 100%)}
        /* The light one: the gradient hero's wash and blobs, with dark text. */
        .ncx-sc__photo--wash{background:radial-gradient(38% 46% at 18% 28%,var(--g1),transparent 66%),radial-gradient(44% 52% at 78% 16%,var(--g2),transparent 66%),
          radial-gradient(46% 54% at 62% 88%,var(--g3),transparent 66%),radial-gradient(42% 50% at 8% 86%,var(--g4),transparent 66%),var(--wash)}
        .ncx-sc__photo--wash .ncx-sc__who{color:var(--ncx-ink)}
        .ncx-sc__photo--wash .ncx-sc__dot{background:var(--ncx-navy)}
        .ncx-sc__photo--wash .ncx-sc__dot span{background:var(--ncx-white)}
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
