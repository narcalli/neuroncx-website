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
 * of copy and the industries served as chips, all sitting at the foot of the
 * photo. The wash is what keeps the white heading readable over any photo, so
 * it is not optional. The chips carry their own light ground instead.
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

        /* The copy sits at the foot of the banner, and the shape comes from a
           spacer sharing its grid cell rather than aspect-ratio on the banner
           itself. aspect-ratio would give the box a definite height, and copy
           taller than it (chips wrapping to four rows at 390px, with a heading
           above them) would be clipped by the overflow rather than growing it.
           Sharing one cell makes the ratio a floor: the row takes whichever of
           the two is taller. */
        .ncx-cib .banner{position:relative;display:grid;grid-template-areas:'banner';
          margin-top:44px;border-radius:24px;overflow:hidden}
        .ncx-cib .banner::before{content:'';grid-area:banner;aspect-ratio:16/7.2;min-height:260px}
        .ncx-cib .banner img{object-fit:cover}
        /* The wash runs top to bottom, darkest where the copy sits. A wash that
           thinned out sideways left whichever chip wrapped to the light end on
           bare photo. */
        .ncx-cib .wash{position:absolute;inset:0;
          background:linear-gradient(180deg,rgba(26,32,53,.05) 0%,rgba(26,32,53,.78) 100%)}

        .ncx-cib .copy{grid-area:banner;align-self:end;position:relative;display:flex;
          flex-direction:column;gap:18px;padding:clamp(28px,5vw,56px)}
        .ncx-cib .banner-heading{margin:0;max-width:20ch;font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;font-size:clamp(20px,2.4vw,26px);line-height:1.2;color:var(--ncx-on-navy)}

        .ncx-cib .chips{display:flex;flex-wrap:wrap;gap:12px;margin:0;padding:0;list-style:none}
        /* A near-opaque white chip with navy label, so legibility comes from the
           chip itself and not from how dark the photo happens to be underneath.
           Surface and ink tokens remap together inside a highlight: the fill
           becomes the raise surface and the label goes light, so the pairing
           holds in both states. */
        .ncx-cib .chips li{padding:10px 18px;border-radius:999px;
          background:color-mix(in srgb, var(--ncx-white) 93%, transparent);
          font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:13.5px;
          color:var(--ncx-ink)}

        @media(max-width:767px){
          .ncx-cib .banner::before{aspect-ratio:4/3}
          /* Narrow widths stack the chips into several rows, which pushes a
             banner heading up into the thin end of the wash where a bright
             photo would wash it out. Raise the floor here only, so the wider
             view keeps the reference gradient. */
          .ncx-cib .wash{
            background:linear-gradient(180deg,rgba(26,32,53,.45) 0%,rgba(26,32,53,.82) 100%)}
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
