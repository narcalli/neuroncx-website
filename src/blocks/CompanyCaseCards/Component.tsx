import React from 'react'
import Image from 'next/image'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'

type Link = {
  label?: string | null
  url?: string | null
}

type Card = {
  tag?: string | null
  title?: string | null
  challenge?: string | null
  outcome?: string | null
  image?: MediaValue
  imageAlt?: string | null
  link?: Link | null
  id?: string | null
}

type Props = {
  eyebrow?: string | null
  heading?: string | null
  cards?: Card[] | null
  challengeLabel?: string | null
  outcomeLabel?: string | null
  disclosure?: string | null
  footerLink?: Link | null
}

/**
 * Company case cards: deployments typed straight into the page, each as a
 * photo card with the challenge and the outcome.
 */
export const CompanyCaseCardsBlock: React.FC<Props> = ({
  eyebrow,
  heading,
  cards,
  challengeLabel,
  outcomeLabel,
  disclosure,
  footerLink,
}) => {
  const items = (cards || []).filter((c) => c?.title && c?.challenge && c?.outcome)
  if (!items.length) return null

  const challengeWord = challengeLabel || 'Challenge'
  const outcomeWord = outcomeLabel || 'Outcome'
  const hasFooterLink = Boolean(footerLink?.url && footerLink?.label)
  const hasFooter = Boolean(disclosure) || hasFooterLink

  return (
    <section className="ncx-ccc">
      <style>{`
        .ncx-ccc{color:var(--ncx-body);font-family:var(--font-body),Arial,sans-serif}
        .ncx-ccc .eyebrow{margin:0 0 16px;font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          font-weight:600;color:var(--ncx-crimson-ink)}
        .ncx-ccc h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:34px;
          line-height:1.18;max-width:22ch;margin:0;color:var(--ncx-ink)}

        .ncx-ccc .grid{margin-top:40px;display:grid;gap:20px;grid-template-columns:repeat(3,1fr)}
        .ncx-ccc .card{display:flex;flex-direction:column;background:var(--ncx-white);
          border:1px solid var(--ncx-rule);border-radius:16px;overflow:hidden}

        .ncx-ccc .photo{position:relative;aspect-ratio:16/10}
        .ncx-ccc .photo img{object-fit:cover}

        .ncx-ccc .body{display:flex;flex-direction:column;flex:1;padding:20px 22px}
        .ncx-ccc .tag{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:11px;
          text-transform:uppercase;letter-spacing:.08em;color:var(--ncx-crimson-ink)}
        .ncx-ccc .title{margin:8px 0 0;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:16.5px;color:var(--ncx-ink)}
        .ncx-ccc .para{margin:10px 0 0;font-size:14px;line-height:1.6;color:var(--ncx-muted)}
        .ncx-ccc .para b{font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          color:var(--ncx-ink)}
        .ncx-ccc .link{margin-top:auto;padding-top:14px;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:14px;color:var(--ncx-link)}
        .ncx-ccc .link:hover{text-decoration:underline}
        .ncx-ccc .link .arrow{margin-left:6px}

        .ncx-ccc .footer{display:flex;justify-content:space-between;align-items:baseline;gap:16px;
          margin-top:20px}
        .ncx-ccc .disclosure{margin:0;max-width:70ch;font-size:12.5px;line-height:1.6;color:var(--ncx-muted)}
        .ncx-ccc .all{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:13.5px;
          color:var(--ncx-link);white-space:nowrap}
        .ncx-ccc .all:hover{text-decoration:underline}
        .ncx-ccc .all .arrow{margin-left:6px}

        @media(max-width:991px){
          .ncx-ccc .grid{grid-template-columns:repeat(2,1fr)}
        }
        @media(max-width:767px){
          .ncx-ccc .grid{grid-template-columns:1fr}
          .ncx-ccc .footer{flex-direction:column;align-items:flex-start;gap:10px}
          .ncx-ccc .all{white-space:normal}
        }
      `}</style>

      <div className="ncx-container">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        {heading ? <h2>{heading}</h2> : null}

        <Reveal as="div" className="grid" stagger>
          {items.map((card, i) => {
            const pic = pickMedia(card.image, 'wide')
            const showLink = Boolean(card.link?.url && card.link?.label)
            return (
              <div className="card" key={card.id || i}>
                <div className="photo">
                  {pic ? (
                    <Image
                      src={pic.src}
                      alt={card.imageAlt || pic.alt}
                      fill
                      sizes="(max-width: 767px) 100vw, (max-width: 991px) 50vw, 33vw"
                      unoptimized={pic.unoptimized}
                    />
                  ) : null}
                </div>
                <div className="body">
                  <span className="tag">{card.tag}</span>
                  <h3 className="title">{card.title}</h3>
                  <p className="para">
                    <b>{challengeWord}</b> {card.challenge}
                  </p>
                  <p className="para">
                    <b>{outcomeWord}</b> {card.outcome}
                  </p>
                  {showLink ? (
                    <a className="link" href={card.link!.url as string}>
                      {card.link!.label}
                      <span className="arrow" aria-hidden="true">
                        {'→'}
                      </span>
                    </a>
                  ) : null}
                </div>
              </div>
            )
          })}
        </Reveal>

        {hasFooter ? (
          <div className="footer">
            {disclosure ? <p className="disclosure">{disclosure}</p> : <span />}
            {hasFooterLink ? (
              <a className="all" href={footerLink!.url as string}>
                {footerLink!.label}
                <span className="arrow" aria-hidden="true">
                  {'→'}
                </span>
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
