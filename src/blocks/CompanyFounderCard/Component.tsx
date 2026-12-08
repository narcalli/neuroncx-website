import React from 'react'
import Image from 'next/image'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { BlockIcon } from '@/components/BlockIcon'
import { Reveal } from '@/motion/Reveal'

type Fact = {
  label?: string | null
  id?: string | null
}

type LinkItem = {
  label?: string | null
  url?: string | null
  icon?: string | null
  id?: string | null
}

type Quote = {
  text?: string | null
  attribution?: string | null
}

type Props = {
  eyebrow?: string | null
  heading?: string | null
  photo?: MediaValue
  photoAlt?: string | null
  badge?: string | null
  name?: string | null
  role?: string | null
  quickFacts?: Fact[] | null
  bio?: string | null
  quote?: Quote | null
  links?: LinkItem[] | null
}

// The CMS offers link, email and phone; the icon library names them differently.
const ICON_NAMES: Record<string, string> = {
  link: 'link',
  email: 'mail',
  phone: 'phone',
}

/**
 * Founder card: one person, with their photo, a line of facts, a short bio
 * and something they have said.
 */
export const CompanyFounderCardBlock: React.FC<Props> = ({
  eyebrow,
  heading,
  photo,
  photoAlt,
  badge,
  name,
  role,
  quickFacts,
  bio,
  quote,
  links,
}) => {
  if (!name || !bio) return null

  const pic = pickMedia(photo, 'small')
  const facts = (quickFacts || []).filter((f) => f?.label)
  const pills = (links || []).filter((l) => l?.label && l?.url)
  const hasQuote = Boolean(quote?.text)

  return (
    <section className="ncx-cfc">
      <style>{`
        .ncx-cfc{color:var(--ncx-body);font-family:var(--font-body),Arial,sans-serif}
        .ncx-cfc .eyebrow{margin:0 0 16px;font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          font-weight:600;color:var(--ncx-crimson-ink)}
        .ncx-cfc h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:34px;
          line-height:1.18;max-width:22ch;margin:0;color:var(--ncx-ink)}

        /* Crimson at band scale reads on either ground, so the top rule stays
           the flat accent while the card ground remaps with the highlight. */
        .ncx-cfc .card{margin-top:40px;display:grid;grid-template-columns:300px 1fr;gap:32px;
          align-items:center;background:var(--ncx-cloud);border:1px solid var(--ncx-rule);
          border-top:4px solid var(--ncx-crimson);border-radius:20px;overflow:hidden}

        .ncx-cfc .panel{display:grid;place-items:center;padding:32px 0;
          background:linear-gradient(145deg,var(--ncx-cloud) 0%,var(--ncx-crimson-tint) 100%);
          border-radius:20px}
        .ncx-cfc .frame{position:relative;line-height:0}
        .ncx-cfc .frame img{width:220px;height:260px;object-fit:cover;border-radius:20px;
          border:3px solid var(--ncx-white);box-shadow:var(--ncx-shadow)}
        .ncx-cfc .badge{position:absolute;left:12px;bottom:12px;padding:4px 12px;border-radius:999px;
          background:var(--ncx-crimson);color:var(--ncx-on-navy);
          font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:11.5px;
          text-transform:uppercase;letter-spacing:.06em;line-height:1.6}

        .ncx-cfc .copy{padding:32px 32px 32px 0}
        .ncx-cfc .name{margin:0;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:20px;color:var(--ncx-ink)}
        .ncx-cfc .role{margin:4px 0 0;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:13.5px;color:var(--ncx-crimson-ink)}

        .ncx-cfc .facts{display:flex;flex-wrap:wrap;align-items:center;gap:10px;
          margin:12px 0 0;padding:0;list-style:none;font-size:13px;color:var(--ncx-muted)}
        /* Separator dots are drawn, not written, so they stay out of the text. */
        .ncx-cfc .facts li{display:flex;align-items:center;gap:10px}
        .ncx-cfc .facts li+li::before{content:'';width:3px;height:3px;border-radius:50%;
          background:var(--ncx-faint);flex:0 0 auto}

        .ncx-cfc .bio{margin:18px 0 0;font-size:15px;line-height:1.7;max-width:60ch;
          color:var(--ncx-muted)}

        .ncx-cfc .quote{position:relative;margin:22px 0 0;padding-left:28px}
        .ncx-cfc .quote .mark{position:absolute;left:0;top:-6px;
          font-family:var(--font-display),Arial,sans-serif;font-weight:700;font-size:34px;
          line-height:1;color:var(--ncx-crimson-ink)}
        .ncx-cfc .quote .words{margin:0;font-size:15.5px;line-height:1.6;font-style:italic;
          color:var(--ncx-ink)}
        .ncx-cfc .quote .attr{display:block;margin-top:10px;font-size:12.5px;color:var(--ncx-muted)}

        .ncx-cfc .links{display:flex;flex-wrap:wrap;gap:8px;margin:24px 0 0;padding:0;list-style:none}
        .ncx-cfc .pill{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;
          background:var(--ncx-white);border:1px solid var(--ncx-rule);border-radius:8px;
          font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:14px;
          color:var(--ncx-ink)}
        .ncx-cfc .pill svg{width:16px;height:16px;flex:0 0 auto}
        .ncx-cfc .pill:hover{background:var(--ncx-cloud);border-color:var(--ncx-ink)}

        @media(max-width:767px){
          .ncx-cfc .card{grid-template-columns:1fr;gap:0}
          .ncx-cfc .panel{border-radius:0}
          .ncx-cfc .copy{padding:28px 24px;text-align:center}
          .ncx-cfc .name,.ncx-cfc .bio{margin-left:auto;margin-right:auto}
          .ncx-cfc .facts,.ncx-cfc .links{justify-content:center}
          .ncx-cfc .quote{padding-left:0;text-align:left;display:inline-block}
        }
      `}</style>

      <div className="ncx-container">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        {heading ? <h2>{heading}</h2> : null}

        <Reveal as="div" className="card">
          <div className="panel">
            <div className="frame">
              {pic ? (
                <Image
                  src={pic.src}
                  alt={photoAlt || pic.alt}
                  width={220}
                  height={260}
                  sizes="220px"
                  unoptimized={pic.unoptimized}
                />
              ) : null}
              {badge ? <span className="badge">{badge}</span> : null}
            </div>
          </div>

          <div className="copy">
            <h3 className="name">{name}</h3>
            {role ? <p className="role">{role}</p> : null}

            {facts.length ? (
              <ul className="facts">
                {facts.map((fact, i) => (
                  <li key={fact.id || i}>{fact.label}</li>
                ))}
              </ul>
            ) : null}

            <p className="bio">{bio}</p>

            {hasQuote ? (
              <figure className="quote">
                <span className="mark" aria-hidden="true">
                  {'“'}
                </span>
                <blockquote className="words">{quote!.text}</blockquote>
                {quote!.attribution ? (
                  <figcaption className="attr">{quote!.attribution}</figcaption>
                ) : null}
              </figure>
            ) : null}

            {pills.length ? (
              <ul className="links">
                {pills.map((link, i) => {
                  const url = link.url as string
                  const external = /^https?:/i.test(url)
                  return (
                    <li key={link.id || i}>
                      <a
                        className="pill"
                        href={url}
                        {...(external ? { target: '_blank', rel: 'noopener' } : {})}
                      >
                        <BlockIcon name={ICON_NAMES[link.icon || 'link'] || 'link'} fallback="link" />
                        <span>{link.label}</span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
