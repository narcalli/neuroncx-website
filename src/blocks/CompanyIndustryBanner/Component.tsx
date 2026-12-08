import React from 'react'
import Image from 'next/image'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'

type Chip = {
  label?: string | null
  id?: string | null
}

type Props = {
  eyebrow?: string | null
  heading?: string | null
  lede?: string | null
  image?: MediaValue
  imageAlt?: string | null
  bannerHeading?: string | null
  chips?: Chip[] | null
}

/**
 * Company industry banner: one wide photo with a dark wash over it, a line
 * of copy and the industries served as chips. The wash is what keeps the
 * white copy readable over any photo, so it is not optional.
 */
export const CompanyIndustryBannerBlock: React.FC<Props> = ({
  eyebrow,
  heading,
  lede,
  image,
  imageAlt,
  bannerHeading,
  chips,
}) => {
  const items = (chips || []).filter((c) => c?.label)
  const pic = pickMedia(image, 'hero')
  if (!items.length && !pic) return null

  return (
    <section className="ncx-cib">
      <style>{`
        .ncx-cib{color:var(--ncx-body);font-family:var(--font-body),Arial,sans-serif}
        .ncx-cib .eyebrow{margin:0 0 16px;font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          font-weight:600;color:var(--ncx-crimson-ink)}
        .ncx-cib h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:34px;
          line-height:1.18;max-width:22ch;margin:0;color:var(--ncx-ink)}
        .ncx-cib .lede{margin:16px 0 0;max-width:60ch;font-size:16.5px;line-height:1.6;color:var(--ncx-muted)}

        .ncx-cib .banner{position:relative;margin-top:44px;aspect-ratio:16/7.2;border-radius:24px;
          overflow:hidden}
        .ncx-cib .banner img{object-fit:cover}
        .ncx-cib .wash{position:absolute;inset:0;
          background:linear-gradient(100deg,rgba(26,32,53,.88) 0%,rgba(26,32,53,.55) 45%,rgba(26,32,53,.15) 100%)}

        .ncx-cib .copy{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;
          gap:18px;padding:clamp(28px,5vw,56px)}
        .ncx-cib .banner-heading{margin:0;max-width:20ch;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:clamp(20px,2.4vw,26px);line-height:1.2;color:#fff}

        .ncx-cib .chips{display:flex;flex-wrap:wrap;gap:10px;margin:0;padding:0;list-style:none}
        /* The fill is dark, not a white tint. The wash thins out towards the
           right, so a chip that lands there sits on bare photo; a white tint
           lightens that backdrop and white labels disappear into a bright
           picture. Carrying their own dark ground keeps the labels readable
           wherever they wrap, whatever the photo. */
        .ncx-cib .chips li{padding:9px 18px;border:1px solid rgba(255,255,255,.3);border-radius:999px;
          background:rgba(26,32,53,.62);font-size:13.5px;color:#fff}

        @media(max-width:767px){
          .ncx-cib .banner{aspect-ratio:4/3}
        }
      `}</style>

      <div className="ncx-container">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        {heading ? <h2>{heading}</h2> : null}
        {lede ? <p className="lede">{lede}</p> : null}

        <Reveal as="div" className="banner">
          {pic ? (
            <Image
              src={pic.src}
              alt={imageAlt || pic.alt}
              fill
              sizes="(min-width: 1440px) 1376px, 100vw"
              unoptimized={pic.unoptimized}
            />
          ) : null}
          <div className="wash" />
          <div className="copy">
            {bannerHeading ? <h3 className="banner-heading">{bannerHeading}</h3> : null}
            {items.length ? (
              <Reveal as="ul" className="chips" stagger>
                {items.map((chip, i) => (
                  <li key={chip.id || i}>{chip.label}</li>
                ))}
              </Reveal>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
