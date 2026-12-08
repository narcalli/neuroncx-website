import React from 'react'
import Image from 'next/image'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'

type ButtonValue = { label?: string | null; url?: string | null }

type Props = {
  eyebrow?: string | null
  heading?: string | null
  text?: string | null
  button?: ButtonValue | null
  image?: MediaValue
  imageAlt?: string | null
  imageSide?: 'left' | 'right' | null
}

/**
 * Company careers split: a short pitch to people who might join, with one
 * photo and one button. Plainer than the closing CTA blocks on purpose, so a
 * page that already carries one of those can still run this.
 */
export const CompanyCareersSplitBlock: React.FC<Props> = ({
  eyebrow,
  heading,
  text,
  button,
  image,
  imageAlt,
  imageSide,
}) => {
  if (!heading) return null

  const pic = pickMedia(image, 'wide')
  const side = imageSide === 'left' ? 'left' : 'right'
  const showButton = Boolean(button?.label && button?.url)

  return (
    <section className="ncx-ccs">
      <style>{`
        .ncx-ccs{color:var(--ncx-body);font-family:var(--font-body),Arial,sans-serif}
        .ncx-ccs .grid{display:grid;align-items:center;gap:clamp(32px,5vw,56px);
          grid-template-columns:1fr 1fr}
        .ncx-ccs .copy{order:${side === 'left' ? 2 : 1}}
        .ncx-ccs .media{order:${side === 'left' ? 1 : 2}}

        .ncx-ccs .eyebrow{margin:0 0 16px;font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          font-weight:600;color:var(--ncx-crimson-ink)}
        .ncx-ccs h2{margin:0;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:clamp(22px,2.4vw,28px);line-height:1.2;max-width:20ch;color:var(--ncx-ink)}
        .ncx-ccs .text{margin:14px 0 0;max-width:52ch;font-size:15.5px;line-height:1.7;color:var(--ncx-muted)}

        .ncx-ccs .cta{margin-top:28px}
        .ncx-ccs .btn{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:15px;
          display:inline-flex;align-items:center;padding:14px 24px;border-radius:999px;text-decoration:none;
          background:var(--ncx-crimson);color:var(--ncx-on-navy)}
        .ncx-ccs .btn:hover{background:var(--ncx-crimson-hover)}
        .ncx-ccs .btn:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}

        .ncx-ccs .photo{position:relative;aspect-ratio:5/3.4;border-radius:20px;overflow:hidden}
        .ncx-ccs .photo img{object-fit:cover}

        /* One column below 859px, photo second whatever the photo side says. */
        @media(max-width:859px){
          .ncx-ccs .grid{grid-template-columns:1fr}
          .ncx-ccs .copy{order:1}
          .ncx-ccs .media{order:2}
        }
      `}</style>

      <div className="ncx-container">
        <Reveal as="div" className="grid" stagger>
          <div className="copy">
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h2>{heading}</h2>
            {text ? <p className="text">{text}</p> : null}
            {showButton ? (
              <div className="cta">
                <a className="btn" href={button?.url || '#'}>
                  {button?.label}
                </a>
              </div>
            ) : null}
          </div>

          <div className="media">
            <div className="photo">
              {pic ? (
                <Image
                  src={pic.src}
                  alt={imageAlt || pic.alt}
                  fill
                  sizes="(max-width: 859px) 100vw, 50vw"
                  unoptimized={pic.unoptimized}
                />
              ) : null}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
