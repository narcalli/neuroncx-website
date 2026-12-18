import React, { useId } from 'react'

import { shownButtons } from '@/blocks/HeroHarness/Component'
import { NetworkStage } from '@/components/lazyClient'
import type { HeroNetworkBlock as HeroNetworkProps } from '@/payload-types'

import { EDGES, lineOpacity, lineReversed, NODE_OPACITY, NODES, VIEW } from './geometry'

/** The title split around the highlight's first match; one plain part when there is no match. */
export const highlightParts = (
  headline: string | null | undefined,
  highlight: string | null | undefined,
): { text: string; hl: boolean }[] => {
  const title = (headline ?? '').trim()
  const words = (highlight ?? '').trim()
  const at = words ? title.indexOf(words) : -1
  if (at < 0) return [{ text: title, hl: false }]
  return [
    { text: title.slice(0, at), hl: false },
    { text: words, hl: true },
    { text: title.slice(at + words.length), hl: false },
  ].filter((p) => p.text)
}

/** The intro as one paragraph: any line breaks the editor typed are joined with a space. */
const introText = (intro: string | null | undefined): string =>
  (intro ?? '')
    .split(/\s*\r?\n\s*/)
    .filter(Boolean)
    .join(' ')
    .trim()

const clamp = (v: number | null | undefined, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback

/** An id for this block on the page, safe inside url(#...): its row id, else one React makes. */
const instanceOf = (id: string | null | undefined, made: string) => `hn-${(id || made).replace(/[^\w-]/g, '')}`

/**
 * Hero (network): the dark home page hero (docs/reference/network-hero-demo.html).
 * A centred title (the page's H1), intro and buttons over a network of navy
 * and crimson nodes. Everything here is drawn on the server, including the
 * network in its resting state, so the page shows a still network before any
 * script runs. NetworkStage then animates that same drawing, at the motion
 * level the visitor gets.
 *
 * The section's background colour is a real colour, not only the gradient,
 * and it carries data-nav="dark", so the header switches to its light-on-dark
 * look over it (Header/Component.client.tsx).
 */
export const HeroNetworkBlock: React.FC<
  HeroNetworkProps & { leading?: React.ReactNode; headingLevel?: 'h1' | 'h2' }
> = ({
  id,
  eyebrow,
  headline,
  highlight,
  intro,
  buttons,
  headingSize,
  introMaxWidth,
  motion,
  speed,
  autoPointer,
  leading,
  headingLevel = 'h1',
}) => {
  const instance = instanceOf(id, useId())
  const Heading = headingLevel === 'h2' ? 'h2' : 'h1'
  const label = eyebrow?.trim()
  const paragraph = introText(intro)
  const shown = shownButtons((buttons ?? []).map((b) => ({ ...b, label: b.label?.trim() || null })))
  const vars = {
    '--hn-h': `${clamp(headingSize, 32, 64, 60)}px`,
    '--hn-intro': `${clamp(introMaxWidth, 560, 900, 820)}px`,
  } as React.CSSProperties
  const grad = (i: number) => `${instance}-g${i}`

  return (
    <section className="ncx-hn" data-nav="dark" data-hn={instance} data-lead={leading ? '' : undefined} style={vars}>
      <style>{heroCss}</style>
      {leading ? (
        <div className="hn-lead">
          <div className="ncx-container">{leading}</div>
        </div>
      ) : null}
      <div className="hn-blobwrap" data-hn-blob="1" aria-hidden="true">
        <div className="hn-blob hn-b1" data-loop="" />
      </div>
      <div className="hn-blobwrap" data-hn-blob="2" aria-hidden="true">
        <div className="hn-blob hn-b2" data-loop="" />
      </div>
      <svg
        className="hn-net"
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
        focusable="false"
        data-loop=""
      >
        <defs>
          {EDGES.map(([a, b], i) => (
            <linearGradient
              key={i}
              id={grad(i)}
              gradientUnits="userSpaceOnUse"
              x1={NODES[a][0]}
              y1={NODES[a][1]}
              x2={NODES[b][0]}
              y2={NODES[b][1]}
            >
              <stop offset="0" className={NODES[a][3] ? 'hn-sr' : 'hn-sb'} />
              <stop offset="1" className={NODES[b][3] ? 'hn-sr' : 'hn-sb'} />
            </linearGradient>
          ))}
        </defs>
        <g data-hn-g="lines">
          {EDGES.map(([a, b], i) => (
            <line
              key={i}
              className={lineReversed(i) ? 'hn-line hn-rev' : 'hn-line'}
              x1={NODES[a][0]}
              y1={NODES[a][1]}
              x2={NODES[b][0]}
              y2={NODES[b][1]}
              stroke={`url(#${grad(i)})`}
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeOpacity={lineOpacity(i)}
            />
          ))}
        </g>
        <g data-hn-g="links" />
        <g data-hn-g="pulses" />
        <g data-hn-g="nodes">
          <g data-hn-g="rings" />
          {NODES.map(([x, y, r, colour], i) => (
            <circle key={i} className={colour ? 'hn-fr' : 'hn-fb'} cx={x} cy={y} r={r} fillOpacity={NODE_OPACITY} />
          ))}
          <g data-hn-g="pointers" />
        </g>
      </svg>
      <div className="hn-scrim" aria-hidden="true" />
      <div className="hn-copy">
        {label ? <p className="hn-eyebrow">{label}</p> : null}
        <Heading>
          {highlightParts(headline, highlight).map((p, i) =>
            p.hl ? (
              <span key={i} className="hn-hl">
                {p.text}
              </span>
            ) : (
              <React.Fragment key={i}>{p.text}</React.Fragment>
            ),
          )}
        </Heading>
        {paragraph ? <p className="hn-intro">{paragraph}</p> : null}
        {shown.length ? (
          <div className="hn-cta">
            {shown.map((b, i) => (
              <a
                key={b.id || i}
                className={`hn-btn hn-btn--${b.look}`}
                href={b.href}
                {...(b.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {b.label}
              </a>
            ))}
          </div>
        ) : null}
      </div>
      <NetworkStage instance={instance} motion={motion} speed={speed} autoPointer={autoPointer !== false} />
    </section>
  )
}

const heroCss = `
  .ncx-hn{position:relative;overflow:hidden;isolation:isolate;display:flex;align-items:center;justify-content:center;
    min-height:max(640px,min(100vh,900px));min-height:max(640px,min(100svh,900px));
    padding:calc(64px + clamp(40px,6vw,72px)) 0 clamp(48px,6vw,72px);
    background-color:var(--ncx-deep);
    background-image:radial-gradient(ellipse 75% 80% at 50% 45%,var(--ncx-deep-glow) 0%,var(--ncx-deep-mid) 50%,var(--ncx-deep) 100%);
    color:var(--ncx-on-navy);font-family:var(--font-body),Arial,sans-serif}
  /* Room for the breadcrumbs, 28px under the header, as on the other heroes. */
  .ncx-hn[data-lead]{padding-top:calc(64px + clamp(72px,8vw,104px))}
  .ncx-hn .hn-lead{position:absolute;top:64px;left:0;right:0;z-index:3;--crumb-top:28px;pointer-events:none}
  .ncx-hn .hn-lead nav,.ncx-hn .hn-lead a{pointer-events:auto}
  .ncx-hn .hn-blobwrap{position:absolute;inset:0;pointer-events:none}
  .ncx-hn .hn-blob{position:absolute;border-radius:50%;animation:ncxHnDrift 24s ease-in-out infinite}
  .ncx-hn .hn-b1{left:-12%;top:-28%;width:55%;height:82%;background:radial-gradient(closest-side,rgba(110,125,200,.18),transparent)}
  .ncx-hn .hn-b2{right:-14%;top:16%;width:58%;height:90%;animation-delay:-12s;background:radial-gradient(closest-side,rgba(229,72,77,.13),transparent)}
  @keyframes ncxHnDrift{0%,100%{transform:translate(0,0)}50%{transform:translate(60px,40px)}}
  .ncx-hn .hn-net{position:absolute;inset:0;width:100%;height:100%}
  .ncx-hn .hn-sb{stop-color:var(--ncx-node-navy)}
  .ncx-hn .hn-sr{stop-color:var(--ncx-node-crimson)}
  .ncx-hn .hn-fb{fill:var(--ncx-node-navy)}
  .ncx-hn .hn-fr{fill:var(--ncx-node-crimson)}
  .ncx-hn .hn-kb{stroke:var(--ncx-node-navy)}
  .ncx-hn .hn-kr{stroke:var(--ncx-node-crimson)}
  .ncx-hn .hn-acc-f{fill:var(--ncx-crimson-on-deep)}
  .ncx-hn .hn-acc-s{stroke:var(--ncx-crimson-on-deep)}
  .ncx-hn .hn-w-f{fill:var(--ncx-on-navy)}
  .ncx-hn .hn-w-s{stroke:var(--ncx-on-navy)}
  .ncx-hn .hn-line{stroke-dasharray:6 5;animation:ncxHnFlow 2s linear infinite}
  .ncx-hn .hn-line.hn-rev{animation-direction:reverse}
  @keyframes ncxHnFlow{from{stroke-dashoffset:22}to{stroke-dashoffset:0}}
  .ncx-hn .hn-scrim{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(ellipse 42% 34% at 50% 50%,rgba(29,34,56,.72),rgba(29,34,56,0) 100%)}
  .ncx-hn .hn-copy{position:relative;z-index:2;width:100%;max-width:1060px;margin:0 auto;padding:0 24px;text-align:center}
  .ncx-hn .hn-eyebrow{margin:0 0 16px;font-size:14px;line-height:1.4;font-weight:500;color:var(--ncx-on-deep-soft)}
  .ncx-hn h1,.ncx-hn h2{margin:0 0 28px;font-family:var(--font-display),Arial,sans-serif;font-weight:700;
    font-size:clamp(36px,5vw,var(--hn-h,60px));line-height:1.1;letter-spacing:-1.5px;color:var(--ncx-on-navy)}
  .ncx-hn .hn-hl{color:var(--ncx-crimson-on-deep)}
  .ncx-hn .hn-intro{margin:0 auto;max-width:var(--hn-intro,820px);font-size:clamp(17px,1.5vw,20px);line-height:1.6;color:var(--ncx-on-deep-soft)}
  .ncx-hn .hn-cta{margin-top:36px;display:flex;flex-wrap:wrap;gap:14px;justify-content:center}
  .ncx-hn .hn-btn{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:0 30px;border-radius:6px;
    font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:17px;text-decoration:none;
    transition:background .2s,border-color .2s,transform .2s}
  .ncx-hn .hn-btn--primary{background:var(--ncx-crimson);color:var(--ncx-on-navy)}
  .ncx-hn .hn-btn--primary:hover{background:var(--ncx-crimson-hover);transform:translateY(-1px)}
  .ncx-hn .hn-btn--secondary{background:transparent;color:var(--ncx-on-navy);border:1px solid var(--ncx-on-navy-rule-strong)}
  .ncx-hn .hn-btn--secondary:hover{border-color:var(--ncx-on-navy);transform:translateY(-1px)}
  .ncx-hn .hn-btn:focus-visible{outline:3px solid var(--ncx-on-navy);outline-offset:3px}
  /* Below 720px: the text starts on the site's left edge. */
  @media (max-width:719.98px){
    .ncx-hn .hn-copy{text-align:left;padding:0 20px}
    .ncx-hn .hn-intro{margin:0}
    .ncx-hn .hn-cta{justify-content:flex-start}
  }
  @media (prefers-reduced-motion:reduce){
    .ncx-hn .hn-line,.ncx-hn .hn-blob{animation:none}
    .ncx-hn .hn-btn{transition:none}
  }
`
