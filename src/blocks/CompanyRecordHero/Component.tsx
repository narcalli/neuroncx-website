import React from 'react'
import Image from 'next/image'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'

type Button = { label?: string | null; url?: string | null; style?: 'primary' | 'secondary' | null; id?: string | null }
type Fact = { label?: string | null; value?: string | null; id?: string | null }
type Badge = { title?: string | null; line?: string | null }

type Props = {
  eyebrow?: string | null
  heading?: string | null
  headingAccent?: string | null
  lede?: string | null
  buttons?: Button[] | null
  image?: MediaValue
  imageAlt?: string | null
  badge?: Badge | null
  facts?: Fact[] | null
  /** Shown at the top of the hero, under the fixed header (a page's breadcrumbs). Not a CMS field. */
  leading?: React.ReactNode
  headingLevel?: 'h1' | 'h2'
}

/**
 * Company hero (record): a hero that pairs a claim with one photo and a row
 * of plain facts about the company, such as entity name, founding year and
 * headquarters.
 */
export const CompanyRecordHeroBlock: React.FC<Props> = ({
  eyebrow,
  heading,
  headingAccent,
  lede,
  buttons,
  image,
  imageAlt,
  badge,
  facts,
  leading,
  headingLevel = 'h1',
}) => {
  if (!heading) return null
  const Heading = headingLevel === 'h2' ? 'h2' : 'h1'

  const pic = pickMedia(image, 'hero')
  const items = (buttons || []).filter((b) => b?.label && b?.url)
  const factItems = (facts || []).filter((f) => f?.label && f?.value)
  const showBadge = Boolean(badge?.title)

  return (
    <section className="ncx-crh">
      <style>{`
        .ncx-crh{position:relative;color:var(--ncx-body);font-family:var(--font-body),Arial,sans-serif;
          padding:calc(64px + clamp(24px,3vw,44px)) 0 clamp(48px,6vw,72px)}
        .ncx-crh .grid{display:grid;align-items:center;gap:48px;grid-template-columns:1.05fr .95fr}
        .ncx-crh .lead{margin-bottom:24px}

        .ncx-crh .eyebrow{margin:0 0 16px;font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          font-weight:600;color:var(--ncx-crimson-ink)}
        .ncx-crh h1,.ncx-crh h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:50px;line-height:1.08;letter-spacing:-.03em;max-width:17ch;margin:0;color:var(--ncx-ink)}
        .ncx-crh .accent{color:var(--ncx-crimson)}
        .ncx-crh .lede{margin:22px 0 0;max-width:52ch;font-size:18px;line-height:1.6;color:var(--ncx-muted)}

        .ncx-crh .cta{display:flex;gap:14px;flex-wrap:wrap;margin-top:28px}
        .ncx-crh .btn{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:15px;
          display:inline-flex;align-items:center;padding:14px 24px;border-radius:999px;text-decoration:none}
        .ncx-crh .btn-primary{background:var(--ncx-crimson);color:var(--ncx-on-navy)}
        .ncx-crh .btn-primary:hover{background:var(--ncx-crimson-hover)}
        .ncx-crh .btn-secondary{background:transparent;color:var(--ncx-ink);border:1px solid var(--ncx-rule)}
        .ncx-crh .btn-secondary:hover{background:var(--ncx-cloud)}
        .ncx-crh .btn:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}

        .ncx-crh .photo{position:relative;aspect-ratio:1/1.1;border-radius:24px;overflow:hidden;
          box-shadow:0 24px 60px -24px rgba(26,32,53,.3)}
        .ncx-crh .photo img{object-fit:cover}

        .ncx-crh .badge{position:absolute;left:20px;right:20px;bottom:20px;display:flex;align-items:center;
          gap:14px;padding:18px 20px;border-radius:16px;background:rgba(255,255,255,.96)}
        .ncx-crh .badge-dot{width:10px;height:10px;flex:none;border-radius:50%;background:#1fae6b}
        .ncx-crh .badge-text{font-size:13.5px;line-height:1.4;color:var(--ncx-body)}
        .ncx-crh .badge-title{display:block;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:14.5px;color:var(--ncx-ink)}

        .ncx-crh .facts{margin-top:48px;display:grid;grid-template-columns:repeat(4,1fr);gap:1px;
          background:var(--ncx-rule);border-radius:16px;overflow:hidden}
        .ncx-crh .fact{background:var(--ncx-white);padding:20px}
        .ncx-crh .fact-k{font-family:var(--font-display),Arial,sans-serif;font-size:11.5px;
          font-weight:500;letter-spacing:.04em;text-transform:uppercase;color:var(--ncx-muted)}
        .ncx-crh .fact-v{margin-top:8px;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:16px;color:var(--ncx-ink)}

        @media(max-width:991px){
          .ncx-crh .grid{grid-template-columns:1fr}
        }
        @media(max-width:767px){
          .ncx-crh h1,.ncx-crh h2{font-size:36px}
          .ncx-crh .facts{grid-template-columns:repeat(2,1fr)}
        }
        @media(max-width:479px){
          .ncx-crh .facts{grid-template-columns:1fr}
        }
        @media(prefers-reduced-motion:reduce){
          .ncx-crh .btn{transition:none}
        }
      `}</style>

      <div className="ncx-container">
        {leading ? <div className="lead">{leading}</div> : null}

        <Reveal as="div" className="grid" stagger>
          <div className="copy">
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <Heading>
              {heading}
              {headingAccent ? <span className="accent"> {headingAccent}</span> : null}
            </Heading>
            {lede ? <p className="lede">{lede}</p> : null}
            {items.length ? (
              <div className="cta">
                {items.map((b, i) => (
                  <a key={b.id || i} className={`btn btn-${b.style || 'primary'}`} href={b.url || '#'}>
                    {b.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div className="photo">
            {pic ? (
              <Image
                src={pic.src}
                alt={imageAlt || pic.alt}
                fill
                sizes="(max-width: 991px) 100vw, 50vw"
                unoptimized={pic.unoptimized}
              />
            ) : null}
            {showBadge ? (
              <div className="badge">
                <span className="badge-dot" />
                <span className="badge-text">
                  <span className="badge-title">{badge?.title}</span>
                  {badge?.line}
                </span>
              </div>
            ) : null}
          </div>
        </Reveal>

        {factItems.length ? (
          <Reveal as="div" className="facts" stagger>
            {factItems.map((f, i) => (
              <div className="fact" key={f.id || i}>
                <div className="fact-k">{f.label}</div>
                <div className="fact-v">{f.value}</div>
              </div>
            ))}
          </Reveal>
        ) : null}
      </div>
    </section>
  )
}
