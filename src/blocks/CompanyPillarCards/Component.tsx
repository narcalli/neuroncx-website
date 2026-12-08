import React from 'react'
import Image from 'next/image'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'

type Card = {
  title?: string | null
  text?: string | null
  image?: MediaValue
  imageAlt?: string | null
  id?: string | null
}

type Props = {
  eyebrow?: string | null
  heading?: string | null
  lede?: string | null
  cards?: Card[] | null
  showNumbers?: boolean | null
}

/**
 * Company pillar cards: the parts of the platform as image cards, numbered
 * in reading order.
 */
export const CompanyPillarCardsBlock: React.FC<Props> = ({ eyebrow, heading, lede, cards, showNumbers }) => {
  const items = (cards || []).filter((c) => c?.title && c?.text)
  if (!items.length) return null

  return (
    <section className="ncx-cpc">
      <style>{`
        .ncx-cpc{color:var(--ncx-body);font-family:var(--font-body),Arial,sans-serif}
        .ncx-cpc .eyebrow{margin:0 0 16px;font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          font-weight:600;color:var(--ncx-crimson-ink)}
        .ncx-cpc h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:34px;
          line-height:1.18;max-width:22ch;margin:0;color:var(--ncx-ink)}
        .ncx-cpc .lede{margin:16px 0 0;max-width:60ch;font-size:16.5px;line-height:1.6;color:var(--ncx-muted)}

        .ncx-cpc .grid{margin-top:48px;display:grid;gap:20px;grid-template-columns:repeat(${items.length},1fr)}
        .ncx-cpc .card{display:flex;flex-direction:column;background:var(--ncx-white);border:1px solid var(--ncx-rule);
          border-radius:16px;overflow:hidden;transition:transform .25s,box-shadow .25s}
        .ncx-cpc .card:hover{transform:translateY(-4px);box-shadow:0 24px 60px -24px rgba(26,32,53,.3)}
        [data-motion='off'] .ncx-cpc .card:hover,[data-motion='reduced'] .ncx-cpc .card:hover{
          transform:none;box-shadow:none}

        .ncx-cpc .photo{position:relative;aspect-ratio:16/11}
        .ncx-cpc .photo img{object-fit:cover}
        .ncx-cpc .num{position:absolute;left:14px;top:14px;padding:5px 11px;border-radius:999px;
          background:rgba(26,32,53,.55);color:#fff;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:12.5px}

        .ncx-cpc .body{display:flex;flex-direction:column;gap:10px;padding:20px 22px 24px}
        .ncx-cpc .title{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:17px;
          color:var(--ncx-ink)}
        .ncx-cpc .text{font-size:14.5px;line-height:1.6;color:var(--ncx-muted)}

        @media(max-width:991px){
          .ncx-cpc .grid{grid-template-columns:repeat(2,1fr)}
        }
        @media(max-width:559px){
          .ncx-cpc .grid{grid-template-columns:1fr}
        }
        @media(prefers-reduced-motion:reduce){
          .ncx-cpc .card{transition:none}
        }
      `}</style>

      <div className="ncx-container">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        {heading ? <h2>{heading}</h2> : null}
        {lede ? <p className="lede">{lede}</p> : null}

        <Reveal as="div" className="grid" stagger>
          {items.map((card, i) => {
            const pic = pickMedia(card.image, 'card')
            const num = String(i + 1).padStart(2, '0')
            return (
              <div className="card" key={card.id || i}>
                <div className="photo">
                  {pic ? (
                    <Image
                      src={pic.src}
                      alt={card.imageAlt || pic.alt}
                      fill
                      sizes="(max-width: 991px) 50vw, 25vw"
                      unoptimized={pic.unoptimized}
                    />
                  ) : null}
                  {showNumbers ? (
                    <span className="num" aria-hidden="true">
                      {num}
                    </span>
                  ) : null}
                </div>
                <div className="body">
                  <h3 className="title">{card.title}</h3>
                  <p className="text">{card.text}</p>
                </div>
              </div>
            )
          })}
        </Reveal>
      </div>
    </section>
  )
}
