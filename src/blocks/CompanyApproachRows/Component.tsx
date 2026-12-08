import React from 'react'
import Image from 'next/image'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'

type Row = {
  index?: string | null
  title?: string | null
  text?: string | null
  image?: MediaValue
  imageAlt?: string | null
  id?: string | null
}

type Props = {
  eyebrow?: string | null
  heading?: string | null
  rows?: Row[] | null
}

/**
 * The index field holds either one part ("01") or two ("01 Grounded"). With
 * two, the separator dot is added here so the editor never types it.
 */
const formatIndex = (raw: string): string => {
  const parts = raw.trim().split(/\s+/)
  if (parts.length < 2) return parts[0] || ''
  return `${parts[0]} · ${parts.slice(1).join(' ')}`
}

/**
 * Company approach rows: a few decisions or principles, one per row, each
 * with a photo, taking turns on the left and right. Each row reveals on its
 * own as it comes into view, rather than the set arriving as one group.
 */
export const CompanyApproachRowsBlock: React.FC<Props> = ({ eyebrow, heading, rows }) => {
  const items = (rows || []).filter((r) => r?.title && r?.text)
  if (!items.length) return null

  return (
    <section className="ncx-car">
      <style>{`
        .ncx-car{color:var(--ncx-body);font-family:var(--font-body),Arial,sans-serif}
        .ncx-car .eyebrow{margin:0 0 16px;font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          font-weight:600;color:var(--ncx-crimson-ink)}
        .ncx-car h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:34px;
          line-height:1.18;max-width:22ch;margin:0;color:var(--ncx-ink)}

        .ncx-car .row{display:grid;align-items:center;grid-template-columns:1fr 1fr;
          gap:clamp(28px,5vw,64px);padding:clamp(36px,5vw,56px) 0;
          border-bottom:1px solid var(--ncx-rule)}
        .ncx-car .row:first-child{margin-top:48px;border-top:1px solid var(--ncx-rule)}
        .ncx-car .row:nth-child(even) .media{order:2}

        .ncx-car .media{position:relative;aspect-ratio:5/3.6;border-radius:16px;overflow:hidden;
          box-shadow:var(--ncx-shadow)}
        .ncx-car .media img{object-fit:cover}

        .ncx-car .idx{display:block;margin-bottom:10px;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:13px;letter-spacing:.06em;text-transform:uppercase;
          color:var(--ncx-crimson-ink)}
        .ncx-car .title{margin:0 0 10px;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:21px;color:var(--ncx-ink)}
        .ncx-car .text{margin:0;max-width:50ch;font-size:15.5px;line-height:1.7;color:var(--ncx-muted)}

        @media(max-width:859px){
          .ncx-car .row{grid-template-columns:1fr;gap:24px}
          .ncx-car .row:nth-child(even) .media{order:0}
        }
      `}</style>

      <div className="ncx-container">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        {heading ? <h2>{heading}</h2> : null}

        <div className="rows">
          {items.map((row, i) => {
            const pic = pickMedia(row.image, 'wide')
            const idx = row.index ? formatIndex(row.index) : ''
            return (
              <Reveal as="div" className="row" key={row.id || i}>
                <div className="media">
                  {pic ? (
                    <Image
                      src={pic.src}
                      alt={row.imageAlt || pic.alt}
                      fill
                      sizes="(max-width: 859px) 100vw, 50vw"
                      unoptimized={pic.unoptimized}
                    />
                  ) : null}
                </div>
                <div className="copy">
                  {idx ? <span className="idx">{idx}</span> : null}
                  <h3 className="title">{row.title}</h3>
                  <p className="text">{row.text}</p>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
