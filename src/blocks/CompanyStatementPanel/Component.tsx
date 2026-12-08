import React from 'react'
import Image from 'next/image'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'

type Props = {
  eyebrow?: string | null
  heading?: string | null
  lede?: string | null
  image?: MediaValue
  imageAlt?: string | null
  imageSide?: 'left' | 'right' | null
}

/**
 * Company statement panel: one navy panel that states what the company is,
 * with a photo beside it. Navy by design, so it never offers a background
 * choice and always counts as the page's one Highlight (navy) block.
 */
export const CompanyStatementPanelBlock: React.FC<Props> = ({ eyebrow, heading, lede, image, imageAlt, imageSide }) => {
  if (!heading) return null

  const pic = pickMedia(image, 'hero')
  const side = imageSide === 'left' ? 'left' : 'right'

  return (
    <section className="ncx-csp">
      <style>{`
        .ncx-csp{padding:clamp(48px,7vw,64px) 0;font-family:var(--font-body),Arial,sans-serif}
        .ncx-csp .panel{background:var(--ncx-navy);color:var(--ncx-on-navy);border-radius:24px;
          padding:clamp(36px,5vw,56px)}
        .ncx-csp .grid{display:grid;align-items:center;gap:40px;
          grid-template-columns:${side === 'left' ? '.9fr 1.1fr' : '1.1fr .9fr'}}
        .ncx-csp .copy{order:${side === 'left' ? 2 : 1}}
        .ncx-csp .media{order:${side === 'left' ? 1 : 2}}

        .ncx-csp .eyebrow{display:flex;align-items:center;gap:8px;margin:0 0 16px;
          font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:12.5px;
          letter-spacing:.09em;text-transform:uppercase;color:#ff8a80}
        .ncx-csp .eyebrow-dash{display:block;width:16px;height:1.5px;background:#ff8a80}
        .ncx-csp h2{margin:0;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:clamp(26px,3vw,34px);line-height:1.18;color:var(--ncx-on-navy)}
        .ncx-csp .lede{margin:16px 0 0;font-size:16.5px;line-height:1.7;color:rgba(255,255,255,.72)}

        .ncx-csp .photo{position:relative;aspect-ratio:4/3;border-radius:16px;overflow:hidden}
        .ncx-csp .photo img{object-fit:cover}

        @media(max-width:991px){
          .ncx-csp .grid{grid-template-columns:1fr}
          .ncx-csp .copy{order:1}
          .ncx-csp .media{order:2}
        }
      `}</style>

      <div className="ncx-container">
        <Reveal as="div" className="panel">
          <div className="grid">
            <div className="copy">
              {eyebrow ? (
                <p className="eyebrow">
                  <span className="eyebrow-dash" />
                  {eyebrow}
                </p>
              ) : null}
              <h2>{heading}</h2>
              {lede ? <p className="lede">{lede}</p> : null}
            </div>

            <div className="media">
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
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
