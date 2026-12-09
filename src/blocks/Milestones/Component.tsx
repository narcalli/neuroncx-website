'use client'

import Image from 'next/image'
import React, { useId, useRef, useState } from 'react'

import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'
import { SplitHeading } from '@/motion/SplitHeading'

type Item = {
  period?: string | null
  badge?: string | null
  title?: string | null
  description?: string | null
  highlight?: string | null
  image?: MediaValue
  imageAlt?: string | null
  id?: string | null
}

type Props = {
  sectionLabel?: string | null
  heading?: string | null
  intro?: string | null
  items?: Item[] | null
}

/**
 * Milestones: a row of period pills that swaps one content card.
 *
 * Follows the WAI-ARIA tabs pattern with manual activation: Left and Right
 * move focus without changing what is shown, Enter or Space opens the focused
 * period, and only one pill is ever in the Tab order. Manual activation is
 * deliberate here, unlike audienceTabs, because arrowing through on the way
 * past should not keep swapping the card out from under a reader.
 *
 * Every panel is in the server rendered HTML, with the ones not selected
 * carrying the hidden attribute, so a crawler reads the whole timeline.
 */
export const MilestonesBlock: React.FC<Props> = ({ sectionLabel, heading, intro, items }) => {
  const list: Item[] = (items || []).filter((m) => m && m.period)
  const [active, setActive] = useState(0)
  // Roving focus is tracked apart from the selection, which is what makes
  // arrowing past a pill possible without opening it.
  const [focused, setFocused] = useState(0)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const uid = useId()
  if (!list.length) return null

  const headingId = `${uid}-heading`
  const tabId = (i: number) => `${uid}-tab-${i}`
  const panelId = (i: number) => `${uid}-panel-${i}`

  const moveFocus = (i: number) => {
    setFocused(i)
    refs.current[i]?.focus()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const last = list.length - 1
    const next =
      e.key === 'ArrowRight' ? (focused === last ? 0 : focused + 1)
      : e.key === 'ArrowLeft' ? (focused === 0 ? last : focused - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : null
    if (next === null) return
    e.preventDefault()
    moveFocus(next)
  }

  const open = (i: number) => {
    setActive(i)
    setFocused(i)
  }

  return (
    <section className="ncx-ms">
      <style>{css}</style>
      <div className="ncx-container">
        {sectionLabel ? (
          <Reveal as="p" from="left" className="ms-label">
            {sectionLabel}
          </Reveal>
        ) : null}
        <SplitHeading as="h2" id={headingId}>
          {heading}
        </SplitHeading>
        {intro ? (
          <Reveal as="p" className="ms-intro">
            {intro}
          </Reveal>
        ) : null}

        <div className="ms-tablist" role="tablist" aria-labelledby={headingId} onKeyDown={onKeyDown}>
          {list.map((m, i) => (
            <button
              key={m.id || i}
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="tab"
              id={tabId(i)}
              aria-selected={i === active}
              aria-controls={panelId(i)}
              tabIndex={i === focused ? 0 : -1}
              onClick={() => open(i)}
              onFocus={() => setFocused(i)}
            >
              {m.period}
            </button>
          ))}
        </div>

        {list.map((m, i) => {
          const pic = pickMedia(m.image, 'wide')
          return (
            <div
              className="ms-card"
              role="tabpanel"
              id={panelId(i)}
              aria-labelledby={tabId(i)}
              hidden={i !== active}
              tabIndex={0}
              key={m.id || i}
            >
              {/* Keyed on the open period so a swap replays the fade. */}
              <div className="ms-text" key={`t${active}`}>
                <p className="ms-badge">
                  <span className="dot" aria-hidden="true" />
                  {m.period} &middot; {m.badge}
                </p>
                <h3>{m.title}</h3>
                <p className="ms-desc">{m.description}</p>
                {m.highlight ? (
                  <p className="ms-highlight">
                    <span className="hl-dot" aria-hidden="true" />
                    <span>{m.highlight}</span>
                  </p>
                ) : null}
              </div>
              <div className={`ms-visual${pic ? ' has-image' : ''}`} key={`v${active}`}>
                {pic ? (
                  <Image
                    src={pic.src}
                    alt={m.imageAlt || pic.alt}
                    fill
                    sizes="(max-width: 759px) 100vw, 45vw"
                    unoptimized={pic.unoptimized}
                  />
                ) : (
                  <>
                    <span className="era" aria-hidden="true">
                      {m.period}
                    </span>
                    <span className="era-label">{m.badge}</span>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

const css = `
  .ncx-ms{padding:clamp(56px,7vw,88px) 0;font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
  .ncx-ms .ms-label{font-family:var(--font-display),Arial,sans-serif;font-size:14px;font-weight:500;
    color:var(--ncx-crimson-ink);margin:0 0 12px}
  .ncx-ms h2{font-family:var(--font-display),Arial,sans-serif;font-weight:500;font-size:clamp(28px,3.4vw,38px);
    letter-spacing:-.03em;line-height:1.15;margin:0;max-width:var(--ncx-heading-max);color:var(--ncx-ink)}
  .ncx-ms .ms-intro{color:var(--ncx-muted);margin:14px 0 0;max-width:64ch;font-size:18px;line-height:1.6}

  /* The pill row wraps rather than scrolls: period labels are short. */
  .ncx-ms .ms-tablist{display:flex;flex-wrap:wrap;gap:10px;margin-top:36px}
  .ncx-ms [role="tab"]{min-height:44px;padding:10px 20px;border-radius:999px;border:1px solid var(--ncx-rule);
    background:var(--ncx-white);font-family:var(--font-display),Arial,sans-serif;font-size:14.5px;font-weight:500;
    line-height:1.3;white-space:nowrap;color:var(--ncx-muted);cursor:pointer;
    transition:color .2s,border-color .2s,background-color .2s}
  .ncx-ms [role="tab"]:hover{border-color:var(--ncx-ink);color:var(--ncx-ink)}
  .ncx-ms [role="tab"][aria-selected="true"]{background:var(--ncx-navy);border-color:var(--ncx-navy);color:var(--ncx-on-navy)}
  .ncx-ms [role="tab"]:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}

  .ncx-ms .ms-card{margin-top:28px;border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-card);overflow:hidden;
    display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);min-height:360px}
  .ncx-ms .ms-card[hidden]{display:none}
  .ncx-ms .ms-card:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:4px}

  .ncx-ms .ms-text{padding:clamp(28px,4vw,44px);display:flex;flex-direction:column;justify-content:center}
  .ncx-ms .ms-badge{display:flex;align-items:center;gap:8px;margin:0 0 18px;font-size:12.5px;color:var(--ncx-muted)}
  .ncx-ms .ms-badge .dot{width:6px;height:6px;border-radius:50%;background:var(--ncx-crimson);flex:none}
  .ncx-ms .ms-text h3{font-family:var(--font-display),Arial,sans-serif;font-weight:500;
    font-size:clamp(22px,2.4vw,27px);letter-spacing:-.02em;line-height:1.25;margin:0;max-width:18ch;color:var(--ncx-ink)}
  .ncx-ms .ms-desc{margin:16px 0 0;font-size:16px;line-height:1.7;color:var(--ncx-muted);max-width:46ch}
  .ncx-ms .ms-highlight{margin:24px 0 0;display:inline-flex;align-items:baseline;gap:9px;padding:12px 16px;
    border-radius:10px;background:var(--ncx-cloud);width:fit-content}
  .ncx-ms .ms-highlight .hl-dot{width:7px;height:7px;border-radius:50%;background:var(--ncx-crimson);flex:none;
    transform:translateY(-1px)}
  .ncx-ms .ms-highlight span:last-child{font-size:13.5px;line-height:1.5;font-weight:500;color:var(--ncx-ink)}

  /* No photo: the period becomes the panel art rather than a stock image. */
  .ncx-ms .ms-visual{position:relative;background:var(--ncx-navy);display:flex;align-items:center;
    justify-content:center;padding:32px;overflow:hidden}
  .ncx-ms .ms-visual .era{position:absolute;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
    font-size:clamp(64px,9vw,110px);line-height:1;letter-spacing:-.03em;color:rgba(255,255,255,.14)}
  .ncx-ms .ms-visual .era-label{position:relative;max-width:22ch;text-align:center;font-size:14px;font-weight:500;
    color:var(--ncx-on-navy)}
  .ncx-ms .ms-visual.has-image{padding:0}
  .ncx-ms .ms-visual img{object-fit:cover}

  /* The swap fades the two panels in; the pills stay put. */
  .ncx-ms .ms-text,.ncx-ms .ms-visual{animation:ncxMsIn .35s ease}
  @keyframes ncxMsIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}

  @media (max-width:759.98px){
    .ncx-ms .ms-card{grid-template-columns:minmax(0,1fr)}
    .ncx-ms .ms-visual{min-height:220px}
  }
  @media (prefers-reduced-motion:reduce){
    .ncx-ms [role="tab"]{transition:none}
    .ncx-ms .ms-text,.ncx-ms .ms-visual{animation:none}
  }
  :root[data-motion="reduced"] .ncx-ms [role="tab"],
  :root[data-motion="off"] .ncx-ms [role="tab"]{transition:none}
  :root[data-motion="reduced"] .ncx-ms .ms-text,
  :root[data-motion="reduced"] .ncx-ms .ms-visual,
  :root[data-motion="off"] .ncx-ms .ms-text,
  :root[data-motion="off"] .ncx-ms .ms-visual{animation:none}
`
