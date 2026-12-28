'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

import { isStill } from '@/motion/still'
import { DURATION, EASE, IN_VIEW } from '@/motion/tokens'
import { isPastStart, useOnceInView } from '@/motion/useOnceInView'
import { useMotionLevel } from '@/motion/useMotionLevel'
import type { ExpandingCardCtaBlock as BlockFields } from '@/payload-types'

import { WORDMARK_HEIGHT, WORDMARK_PATH, WORDMARK_VIEWBOX, WORDMARK_WIDTH } from './wordmarkPath'

/**
 * The block's fields. The Background wordmark group is missing on blocks
 * saved before it existed, and on closing CTAs built in code (hub, entry and
 * customer pages): both draw the wordmark, at medium.
 */
type ExpandingCardCtaProps = Omit<BlockFields, 'backgroundWordmark'> & {
  backgroundWordmark?: Partial<NonNullable<BlockFields['backgroundWordmark']>> | null
}

type Shape = ExpandingCardCtaProps['startShape']
type Strength = NonNullable<BlockFields['backgroundWordmark']>['strength']

/** The wordmark's white alpha for each strength; under 700px wide the CSS takes 0.85 of it. */
const WORDMARK_ALPHA: Record<Strength, number> = { subtle: 0.08, medium: 0.12, strong: 0.16 }
/** The share of the letters' height shown: the panel's bottom edge cuts off the rest. */
const WORDMARK_SHOWN = 0.85

/**
 * The glow's crimson runs at 120 degrees across the letters, as a CSS
 * linear-gradient would: the line through the viewBox's centre, long enough
 * that its ends meet the box's far corners.
 */
const GLOW_LINE = (() => {
  const a = (120 * Math.PI) / 180
  const [dx, dy] = [Math.sin(a), -Math.cos(a)]
  const half = (Math.abs(WORDMARK_WIDTH * dx) + Math.abs(WORDMARK_HEIGHT * dy)) / 2
  const [cx, cy] = [WORDMARK_WIDTH / 2, WORDMARK_HEIGHT / 2]
  const at = (n: number) => n.toFixed(1)
  return { x1: at(cx - dx * half), y1: at(cy - dy * half), x2: at(cx + dx * half), y2: at(cy + dy * half) }
})()

/** The glow eases towards the mouse by this share of the distance left each frame, and stops within settle px. */
const FOLLOW = { share: 0.18, settle: 0.5 }

/** Ease in and out, for the one sweep. */
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** pointer: a mouse, so the glow follows it. touch: no hover, so the glow rests in one place. */
type Glow = 'pointer' | 'touch'

/**
 * The closed card for each start shape, from the panel's width w and height
 * h: side = min(w * byWidth, h * byHeight) is the card's height, and its
 * width is side * aspect. Below 700px wide every shape uses the phone sizes.
 */
const SHAPES: Record<Shape, { byWidth: number; byHeight: number; aspect: number }> = {
  square: { byWidth: 0.3, byHeight: 0.52, aspect: 1 },
  portrait: { byWidth: 0.24, byHeight: 0.62, aspect: 0.78 },
  wide: { byWidth: 0.46, byHeight: 0.42, aspect: 1.85 },
}
const PHONE = { below: 700, byWidth: 0.62, byHeight: 0.34 }
/** The closed card never covers more than this share of the panel. */
const MAX_SHARE = { width: 0.92, height: 0.86 }

/**
 * With the wordmark on, where the content sits in the panel, in px from its
 * top: above is the space above the wordmark, centre the middle of the
 * content (the inner column) in that space. view is the window's height.
 */
export type Room = { above: number; centre: number; view?: number }

/** The card opens as its centre reaches the in-view line; it keeps this many px clear of the window's bottom then. */
const VIEW_CLEAR = 16

/**
 * The inset that leaves the closed card in the middle of a w x h panel, in
 * pixels. Percentages would be measured against the panel's own box, so
 * equal percentages on a wide panel give a rectangle, not a square.
 *
 * With the wordmark on (room), the card centres on the content instead, and
 * its side is held to 86% of the space above the wordmark and to what fits
 * between the panel's top and the wordmark, so no letter shows inside it.
 * It is also held to the window below the in-view line, so the whole card
 * is on screen as it opens.
 */
export const closedInset = (w: number, h: number, shape: Shape, room?: Room): string => {
  const s = SHAPES[shape] ?? SHAPES.square
  const [byWidth, byHeight] = w < PHONE.below ? [PHONE.byWidth, PHONE.byHeight] : [s.byWidth, s.byHeight]
  let side = Math.min(w * byWidth, h * byHeight)
  if (room) side = Math.min(side, room.above * MAX_SHARE.height, 2 * Math.min(room.centre, room.above - room.centre))
  if (room?.view) side = Math.min(side, 2 * (1 - IN_VIEW.ratio) * room.view - 2 * VIEW_CLEAR)
  const cardW = Math.min(side * s.aspect, w * MAX_SHARE.width)
  const cardH = Math.min(side, h * MAX_SHARE.height)
  const centre = room ? room.centre : h / 2
  const top = Math.max(0, centre - cardH / 2)
  const bottom = Math.max(0, h - centre - cardH / 2)
  const x = Math.max(0, (w - cardW) / 2)
  return `inset(${top.toFixed(1)}px ${x.toFixed(1)}px ${bottom.toFixed(1)}px ${x.toFixed(1)}px round 18px)`
}

/** The panel's size, and with the wordmark on, where its content sits (Room). */
const measure = (panel: HTMLElement): { w: number; h: number; room?: Room } => {
  const r = panel.getBoundingClientRect()
  const mark = panel.querySelector('.ecc-mark')
  const inner = panel.querySelector('.ecc-inner')
  if (!mark || !inner) return { w: r.width, h: r.height }
  const m = mark.getBoundingClientRect()
  const i = inner.getBoundingClientRect()
  return { w: r.width, h: r.height, room: { above: m.top - r.top, centre: i.top - r.top + i.height / 2, view: window.innerHeight } }
}

const OPEN_INSET = 'inset(0px 0px 0px 0px round 0px)'
const CLOSED_SHADOW = 'drop-shadow(0 26px 54px rgba(20,26,45,.34))'
const NO_SHADOW = 'drop-shadow(0 0 0 rgba(20,26,45,0))'

/**
 * This block's timings, in ms. The heading lines take the standard slow
 * duration; the rest are the opening's own. Every one uses the standard ease.
 */
const MS = {
  open: 980,
  line: DURATION.slow * 1000,
  lineStagger: 110,
  text: 760,
  descDelay: 300,
  buttonDelay: 560,
  scan: 1200,
  scanDelay: 60,
  markRise: 1100,
  markDelay: 700,
  sweep: 1900,
  glowFade: 400,
}

/** still: drawn open, nothing to play. armed: closed, waiting to come into view. open: playing or played. */
type Phase = 'still' | 'armed' | 'open'

/**
 * Expanding Card CTA: a closing call to action on a full-bleed navy panel,
 * with a centred heading (one or two lines), an optional description and one button.
 * The panel spans the viewport: blocks render straight into <main>, so a
 * plain 100% width is edge to edge with no 100vw overflow. Navy by design,
 * so it counts as the page's one Highlight (navy) block in the CMS.
 *
 * The opening: the panel keeps its final size in normal flow, so it sets the
 * section's height and nothing reflows. Only its clip-path moves, from a
 * small rounded card (the start shape, worked out in pixels from the
 * panel's measured size) to nothing, so the card's edge uncovers the
 * heading rather than the heading growing. It plays once, when the block
 * comes into view (useOnceInView, at the shared in-view line, watching the
 * panel's middle where the card sits); scroll position is never tracked.
 * Whether to close the card at all is still decided by the section: one
 * whose top is already past the line is left open, so nothing the visitor
 * can already see closes.
 *
 * Levels (useMotionLevel): on plays all of it; reduced keeps the panel open
 * and only lifts the text in; off draws it open and still.
 *
 * The background wordmark: "NeuronCx" in Poppins Bold, drawn from a saved
 * SVG path (wordmarkPath.ts), large and faded, last in the panel. The panel
 * becomes a column with no bottom padding, so the wordmark meets its bottom
 * edge, which cuts off the letters' lowest 15%; the inner column fills the
 * space above and stays centred, and the closed card centres on that
 * content, not on the taller panel (Room). It is hidden from assistive
 * technology and carries no text. Switched off, the panel is as it was
 * before the wordmark existed.
 *
 * Its glow, at level on only: a second copy of the path filled with a
 * crimson gradient, seen through a soft circle (a CSS mask) at --wm-x and
 * --wm-y. As the card opens, the word rises into place, then the glow
 * crosses it once. With a mouse, the glow then follows the pointer anywhere
 * on the panel, eased each frame from a ref with no React state, and fades
 * when it leaves. Without hover (touch), it rests at 78% across and 60% down.
 * Reduced and off draw the faint word only.
 *
 * First paint: the server HTML, and the first client render, are the open
 * panel. The closed card is set only after the script runs, only for a
 * block not yet in view, and never when the page reads as still (isStill:
 * the visitor's system asks for less motion, or off/reduced is set). So a
 * reduced or off visitor never sees the closed card, even in the one render
 * after hydration where the level has not yet caught up with their system
 * setting.
 */
export const ExpandingCardCtaBlock: React.FC<ExpandingCardCtaProps> = ({
  headingLine1,
  headingLine2,
  description,
  ctaLabel,
  ctaUrl,
  startShape,
  backgroundWordmark,
  motion,
}) => {
  const level = useMotionLevel(motion)
  const sectionRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const middleRef = useRef<HTMLSpanElement>(null)
  const markRef = useRef<HTMLDivElement>(null)
  const sweptRef = useRef(false)
  const [phase, setPhase] = useState<Phase>('still')
  const [size, setSize] = useState<{ w: number; h: number; room?: Room } | null>(null)
  const [glow, setGlow] = useState<Glow | null>(null)
  // One gradient per block, so two blocks on a page never share one.
  const glowId = `ecc-glow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const shape: Shape = startShape === 'portrait' || startShape === 'wide' ? startShape : 'square'
  // Shown unless switched off; a missing or unknown strength is medium.
  const mark = backgroundWordmark?.show !== false
  const alpha = WORDMARK_ALPHA[backgroundWordmark?.strength as Strength] ?? WORDMARK_ALPHA.medium

  // Arm the opening for a block not yet in view; anything else stays open.
  useEffect(() => {
    const el = sectionRef.current
    const panel = panelRef.current
    if (!el || !panel || level === 'off' || isPastStart(el)) return
    // The level says on for one render after hydration, before the visitor's system setting is read.
    if (level === 'on' && isStill(el)) return
    setSize(measure(panel))
    setPhase('armed')
    return () => setPhase('still')
  }, [level])

  // While closed, keep the card's pixel size in step with the panel.
  useEffect(() => {
    const panel = panelRef.current
    if (!panel || phase !== 'armed' || level !== 'on' || typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      const box = measure(entry.target as HTMLElement)
      setSize({ ...box, w: box.w || width, h: box.h || height })
    })
    watch.observe(panel)
    return () => watch.disconnect()
  }, [phase, level])

  // Whether the glow can follow a mouse, at level on with the wordmark shown.
  useEffect(() => {
    if (level !== 'on' || !mark || typeof window.matchMedia !== 'function') return setGlow(null)
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const pick = () => setGlow(fine.matches ? 'pointer' : 'touch')
    pick()
    fine.addEventListener('change', pick)
    return () => fine.removeEventListener('change', pick)
  }, [level, mark])

  // The glow with a mouse, once the card is open: the one sweep, then the pointer anywhere on the panel.
  useEffect(() => {
    const panel = panelRef.current
    const word = markRef.current
    if (!panel || !word || glow !== 'pointer' || level !== 'on' || phase === 'armed') return
    let frame = 0
    let sweepTimer = 0
    let sweepFrame = 0
    let lit = false
    let [x, y, tx, ty] = [0, 0, 0, 0]
    const place = () => {
      word.style.setProperty('--wm-x', `${x.toFixed(1)}px`)
      word.style.setProperty('--wm-y', `${y.toFixed(1)}px`)
    }
    const light = (on: boolean) => {
      lit = on
      if (on) word.dataset.lit = ''
      else delete word.dataset.lit
    }
    const step = () => {
      x += (tx - x) * FOLLOW.share
      y += (ty - y) * FOLLOW.share
      const settled = Math.abs(tx - x) < FOLLOW.settle && Math.abs(ty - y) < FOLLOW.settle
      if (settled) [x, y] = [tx, ty]
      place()
      frame = settled ? 0 : requestAnimationFrame(step)
    }
    const stopSweep = () => {
      sweptRef.current = true
      window.clearTimeout(sweepTimer)
      cancelAnimationFrame(sweepFrame)
      sweepTimer = sweepFrame = 0
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      stopSweep()
      const r = word.getBoundingClientRect()
      ;[tx, ty] = [e.clientX - r.left, e.clientY - r.top]
      // Coming in, the glow starts at the mouse. Already lit (following, or mid-sweep), it eases over.
      if (!lit) {
        ;[x, y] = [tx, ty]
        place()
        light(true)
      } else if (!frame) frame = requestAnimationFrame(step)
    }
    const leave = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      cancelAnimationFrame(frame)
      frame = 0
      light(false)
    }
    // The sweep: once, after the word has risen as the card opened, left to right, then it fades.
    if (phase === 'open' && !sweptRef.current) {
      sweepTimer = window.setTimeout(() => {
        sweptRef.current = true
        const width = word.clientWidth
        const r = parseFloat(getComputedStyle(word).getPropertyValue('--wm-r')) || 240
        const start = performance.now()
        y = word.clientHeight * 0.5
        const run = (now: number) => {
          const t = Math.min(1, (now - start) / MS.sweep)
          x = -r + (width + 2 * r) * easeInOut(t)
          place()
          if (t < 1) sweepFrame = requestAnimationFrame(run)
          else {
            sweepFrame = 0
            light(false)
          }
        }
        light(true)
        sweepFrame = requestAnimationFrame(run)
      }, MS.markDelay + MS.markRise)
    }
    panel.addEventListener('pointermove', move, { passive: true })
    panel.addEventListener('pointerleave', leave, { passive: true })
    return () => {
      panel.removeEventListener('pointermove', move)
      panel.removeEventListener('pointerleave', leave)
      window.clearTimeout(sweepTimer)
      cancelAnimationFrame(sweepFrame)
      cancelAnimationFrame(frame)
      light(false)
    }
  }, [glow, level, phase])

  // At level on, what opens is the closed card in the middle of the panel, so the shared in-view line
  // watches the panel's middle (the marker) rather than its top edge. Reduced has no card: it keeps the section.
  useOnceInView(level === 'on' ? middleRef : sectionRef, () => setPhase('open'), phase === 'armed')

  if (!headingLine1) return null

  const clips = level === 'on' && phase !== 'still'
  const panelStyle: React.CSSProperties | undefined = clips
    ? phase === 'armed'
      ? size
        ? { clipPath: closedInset(size.w, size.h, shape, size.room) }
        : undefined
      : { clipPath: OPEN_INSET, transition: `clip-path ${MS.open}ms ${EASE.css}` }
    : undefined
  const shadowStyle: React.CSSProperties | undefined = clips
    ? phase === 'armed'
      ? { filter: CLOSED_SHADOW }
      : { filter: NO_SHADOW, transition: `filter ${MS.open}ms ${EASE.css}` }
    : undefined

  return (
    <section
      ref={sectionRef}
      className="ncx-expanding-cta"
      data-shape={shape}
      data-state={phase === 'still' ? undefined : phase}
      data-scan={level === 'on' ? '' : undefined}
      data-glow={level === 'on' && mark && glow ? glow : undefined}
      style={mark ? ({ '--ncx-wordmark-alpha': alpha } as React.CSSProperties) : undefined}
    >
      <style>{css}</style>
      <div className="ecc-shadow" style={shadowStyle}>
        <div className="ecc-panel" ref={panelRef} style={panelStyle} data-mark={mark ? '' : undefined}>
          <span className="ecc-scan" aria-hidden="true" />
          {/* With the wordmark on, the marker's top follows the closed card's centre, on the content. */}
          <span
            className="ecc-middle"
            ref={middleRef}
            aria-hidden="true"
            style={clips && size?.room ? { top: `${size.room.centre.toFixed(1)}px` } : undefined}
          />
          <div className="ecc-inner">
            <h2 className="ecc-heading">
              <span className="ecc-line">
                <span className="ecc-line-text">{headingLine1}</span>
              </span>
              {headingLine2 ? (
                <span className="ecc-line">
                  <span className="ecc-line-text">{headingLine2}</span>
                </span>
              ) : null}
            </h2>
            {description ? <p className="ecc-desc">{description}</p> : null}
            {ctaLabel && ctaUrl ? (
              <a className="ecc-btn" href={ctaUrl}>
                <span className="ecc-btn-label">{ctaLabel}</span>
                <svg className="ecc-btn-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            ) : null}
          </div>
          {mark ? (
            <div className="ecc-mark" ref={markRef} aria-hidden="true">
              <div className="ecc-mark-word">
                <svg viewBox={WORDMARK_VIEWBOX} focusable="false" fill="currentColor">
                  <path d={WORDMARK_PATH} />
                </svg>
                <svg className="ecc-mark-glow" viewBox={WORDMARK_VIEWBOX} focusable="false" fill={`url(#${glowId})`}>
                  <defs>
                    <linearGradient id={glowId} gradientUnits="userSpaceOnUse" {...GLOW_LINE}>
                      <stop offset="0" style={{ stopColor: 'var(--ncx-wm-glow-from)' }} />
                      <stop offset="0.55" style={{ stopColor: 'var(--ncx-crimson)' }} />
                      <stop offset="1" style={{ stopColor: 'var(--ncx-wm-glow-to)' }} />
                    </linearGradient>
                  </defs>
                  <path d={WORDMARK_PATH} />
                </svg>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}

const hover = `${DURATION.base}s ${EASE.css}`
const rise = (ms: number, delay: number) => `opacity ${ms}ms ${EASE.css} ${delay}ms,transform ${ms}ms ${EASE.css} ${delay}ms`

const css = `
  .ncx-expanding-cta{position:relative;background:var(--ncx-paper);font-family:var(--font-body),Arial,sans-serif}
  .ncx-expanding-cta .ecc-panel{position:relative;width:100%;min-height:74vh;box-sizing:border-box;padding:96px 24px;
    display:flex;align-items:center;justify-content:center;background:var(--ncx-navy);color:var(--ncx-on-navy)}
  .ncx-expanding-cta .ecc-inner{position:relative;z-index:1;max-width:880px;margin:auto;display:flex;flex-direction:column;
    align-items:center;text-align:center}

  /* Each heading line sits in its own clipping wrapper, so the lines can be revealed one at a time. The small
     bottom padding keeps descenders inside the wrapper at this tight line height. */
  .ncx-expanding-cta .ecc-heading{margin:0 0 28px;font-family:var(--font-display),Arial,sans-serif;font-weight:600;
    font-size:clamp(34px,5vw,64px);line-height:1.05;letter-spacing:-.025em;color:var(--ncx-on-navy)}
  .ncx-expanding-cta .ecc-line{display:block;overflow:hidden;padding-bottom:.08em;margin-bottom:-.08em}
  .ncx-expanding-cta .ecc-line-text{display:block}

  .ncx-expanding-cta .ecc-desc{margin:0 0 42px;max-width:58ch;font-size:clamp(16px,1.4vw,18px);line-height:1.65;
    color:var(--ncx-on-navy-soft)}

  .ncx-expanding-cta .ecc-btn{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;
    gap:12px;min-height:56px;padding:0 38px;border-radius:3px;background:var(--ncx-crimson);color:var(--ncx-on-navy);
    font-family:var(--font-display),Arial,sans-serif;font-size:16px;font-weight:600;text-decoration:none}
  .ncx-expanding-cta .ecc-btn::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--ncx-crimson-hover);
    transform:scaleX(0);transform-origin:0 50%;transition:transform ${hover}}
  .ncx-expanding-cta .ecc-btn-arrow{flex:none;transition:transform ${hover}}
  .ncx-expanding-cta .ecc-btn:hover::before,.ncx-expanding-cta .ecc-btn:focus-visible::before{transform:scaleX(1)}
  .ncx-expanding-cta .ecc-btn:hover .ecc-btn-arrow,.ncx-expanding-cta .ecc-btn:focus-visible .ecc-btn-arrow{transform:translateX(5px)}
  .ncx-expanding-cta .ecc-btn:focus-visible{outline:2px solid var(--ncx-on-navy);outline-offset:3px}

  /* The scan line: white, brightest in the middle, with a soft glow. At rest it is not seen. */
  .ncx-expanding-cta .ecc-scan{position:absolute;left:0;right:0;top:0;height:1px;pointer-events:none;opacity:0;
    background:linear-gradient(90deg,transparent,rgba(255,255,255,.9) 30%,rgba(255,255,255,.9) 70%,transparent);
    box-shadow:0 0 12px 1px rgba(255,255,255,.35)}

  /* The panel's lower half, from its middle (where the closed card's centre sits) to its bottom edge: what the
     in-view line watches at level on. Its top meets the shared line when the card's centre does. It is not zero
     high: onceInView also fires when its element is wholly in view, and an element with no height counts as
     wholly in view the moment it enters the window. */
  .ncx-expanding-cta .ecc-middle{position:absolute;top:50%;bottom:0;left:0;width:100%;pointer-events:none}

  /* The background wordmark (data-mark on the panel). The panel becomes a column with no bottom padding: the
     inner column fills the space above, its content centred both ways as before, and the wordmark sits last, on
     the bottom edge. Its box shows the top 85% of the letters, so the edge cuts the rest. The fade clears the
     letters before the edge, so no line shows where the panel meets the navy below. The scan line passes over
     it. Without data-mark none of this applies and the panel is as it was. */
  .ncx-expanding-cta .ecc-panel[data-mark]{flex-direction:column;align-items:stretch;padding-bottom:0}
  .ncx-expanding-cta .ecc-panel[data-mark] .ecc-inner{flex:1;margin:0 auto;justify-content:center}
  .ncx-expanding-cta .ecc-panel[data-mark] .ecc-scan{z-index:1}
  .ncx-expanding-cta .ecc-mark{position:relative;flex:none;align-self:center;width:70%;margin-top:40px;overflow:hidden;
    pointer-events:none;aspect-ratio:${WORDMARK_WIDTH} / ${(WORDMARK_HEIGHT * WORDMARK_SHOWN).toFixed(1)};
    color:rgb(255 255 255 / var(--ncx-wordmark-alpha));
    -webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 48%,transparent 100%);
    mask-image:linear-gradient(to bottom,#000 0%,#000 48%,transparent 100%);
    --wm-x:-9999px;--wm-y:50%;--wm-r:240px}
  .ncx-expanding-cta .ecc-mark-word{position:absolute;top:0;left:0;width:100%}
  .ncx-expanding-cta .ecc-mark svg{width:100%;height:auto;display:block}

  /* The glow: the same letters in crimson, seen only inside a soft circle at --wm-x, --wm-y (set from the
     script, in px from the wordmark's corner). Moving the mask is an accepted exception to the "transform and
     opacity only" rule: it repaints the letters alone, and only while the glow moves. Hidden at rest. */
  .ncx-expanding-cta .ecc-mark .ecc-mark-glow{position:absolute;top:0;left:0;opacity:0;transition:opacity ${MS.glowFade}ms ${EASE.css};
    -webkit-mask-image:radial-gradient(circle var(--wm-r) at var(--wm-x) var(--wm-y),#000 0%,rgba(0,0,0,.4) 45%,transparent 100%);
    mask-image:radial-gradient(circle var(--wm-r) at var(--wm-x) var(--wm-y),#000 0%,rgba(0,0,0,.4) 45%,transparent 100%)}
  .ncx-expanding-cta .ecc-mark[data-lit] .ecc-mark-glow{opacity:.9}
  /* No hover (touch), at level on: the glow rests in one place once the card is open, after the word has risen. */
  .ncx-expanding-cta[data-glow="touch"] .ecc-mark{--wm-x:78%;--wm-y:60%}
  .ncx-expanding-cta[data-glow="touch"]:not([data-state="armed"]) .ecc-mark-glow{opacity:.72}
  .ncx-expanding-cta[data-glow="touch"][data-state="open"] .ecc-mark-glow{transition-delay:${MS.markDelay + MS.markRise}ms}

  /* The opening (Component.tsx sets data-state). Armed: the text waits below its line, the copy and button
     lowered and clear. Open: each part rises into place in turn. The transitions live on the open state only,
     so arming is instant. */
  .ncx-expanding-cta[data-state="armed"] .ecc-line-text{transform:translateY(110%)}
  .ncx-expanding-cta[data-state="armed"] .ecc-desc,
  .ncx-expanding-cta[data-state="armed"] .ecc-btn{opacity:0;transform:translateY(14px)}
  .ncx-expanding-cta[data-state="open"] .ecc-line-text{transition:transform ${MS.line}ms ${EASE.css}}
  .ncx-expanding-cta[data-state="open"] .ecc-line + .ecc-line .ecc-line-text{transition-delay:${MS.lineStagger}ms}
  .ncx-expanding-cta[data-state="open"] .ecc-desc{transition:${rise(MS.text, MS.descDelay)}}
  .ncx-expanding-cta[data-state="open"] .ecc-btn{transition:${rise(MS.text, MS.buttonDelay)}}
  /* One pass of the scan line, at level on only. It runs once, so it is not a loop and carries no data-loop. */
  .ncx-expanding-cta[data-state="open"][data-scan] .ecc-scan{animation:ecc-scan ${MS.scan}ms ${EASE.css} ${MS.scanDelay}ms 1 both}
  /* At level on, the wordmark rises into place as the card opens. It moves inside its box, so the crop at the
     panel's edge stays still. */
  .ncx-expanding-cta[data-state="armed"][data-scan] .ecc-mark-word{opacity:0;transform:translateY(35%)}
  .ncx-expanding-cta[data-state="open"][data-scan] .ecc-mark-word{transition:${rise(MS.markRise, MS.markDelay)}}
  @keyframes ecc-scan{0%{top:0%;opacity:0}12%{opacity:1}88%{opacity:1}100%{top:100%;opacity:0}}

  @media (max-width:879.98px){
    .ncx-expanding-cta .ecc-panel{padding:72px 22px;min-height:66vh}
    .ncx-expanding-cta .ecc-btn{width:100%;justify-content:center;box-sizing:border-box}
  }
  @media (max-width:699.98px){
    .ncx-expanding-cta .ecc-mark{color:rgb(255 255 255 / calc(var(--ncx-wordmark-alpha) * .85))}
  }
  @media (max-width:599.98px){
    .ncx-expanding-cta .ecc-mark{--wm-r:110px}
  }
`
