'use client'

import { useEffect } from 'react'

import type { MotionLevel, MotionSetting } from '@/motion/levels'
import { useMotionLevel } from '@/motion/useMotionLevel'

import { EDGES, FLOW_LENGTH, FLOW_MS, lineOpacity, lineReversed, NODE_OPACITY, NODES, speedOf } from './geometry'

const SVG_NS = 'http://www.w3.org/2000/svg'
const REDUCE = '(prefers-reduced-motion: reduce)'
const PULSES = 12

type Point = [number, number]
type Pulse = { el: SVGCircleElement; on: boolean; e: number; from: number; to: number; start: number; dur: number }
type Options = { mode: Exclude<MotionLevel, 'off'>; speed: number; autoPointer: boolean }

const make = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element) => {
  const el = document.createElementNS(SVG_NS, tag)
  for (const k in attrs) el.setAttribute(k, String(attrs[k]))
  parent.appendChild(el)
  return el
}

/** What each element was last given, so an unchanged value is not written again. */
const written = new WeakMap<Element, Record<string, string>>()

/** Sets attributes that changed, numbers to two decimals: most of the drawing is still on any one frame. */
const set = (el: Element, attrs: Record<string, string | number>) => {
  let last = written.get(el)
  if (!last) written.set(el, (last = {}))
  for (const k in attrs) {
    const v = attrs[k]
    const text = typeof v === 'number' ? String(Math.round(v * 100) / 100) : v
    if (last[k] === text) continue
    last[k] = text
    el.setAttribute(k, text)
  }
}

/** The loop draws at most this often: 30 frames a second. */
const FRAME_MS = 1000 / 30

/**
 * Animates the network the server drew (Component.tsx), as the design's script
 * does (docs/reference/network-hero-demo.html). It adds only what moves: the
 * pointer links, the node rings, the pulses and the two pointer markers.
 *
 * At on: drift, the automatic pointer, the visitor's mouse, pulses, and the
 * glow following the pointer; the lines flow in CSS. At reduced: drift and the
 * mouse, with the line flow drawn here, since the site's reduced rule stops
 * looping CSS (globals.css). Returns the cleanup, which puts the drawing back
 * as the server drew it.
 */
const animate = (section: HTMLElement, svg: SVGSVGElement, { mode, speed, autoPointer }: Options): (() => void) => {
  const group = (k: string) => svg.querySelector(`[data-hn-g="${k}"]`)!
  const grads = Array.from(svg.querySelectorAll('defs linearGradient'))
  const lines = Array.from(group('lines').querySelectorAll('line'))
  const dots = Array.from(group('nodes').querySelectorAll(':scope > circle'))
  const blobs = Array.from(section.querySelectorAll<HTMLElement>('[data-hn-blob]'))
  const added: Element[] = []
  const keep = <T extends Element>(el: T) => (added.push(el), el)

  const adj = NODES.map(() => [] as number[])
  EDGES.forEach(([a, b], i) => {
    adj[a].push(i)
    adj[b].push(i)
  })
  // Link lines from each pointer to every node: 0 is the automatic pointer, 1 the visitor's mouse.
  const links = [0, 1].map((p) =>
    NODES.map(() =>
      keep(
        make(
          'line',
          { class: p ? 'hn-w-s' : 'hn-acc-s', 'stroke-width': 1.2, 'stroke-dasharray': '3 5', 'stroke-linecap': 'round', 'stroke-opacity': 0 },
          group('links'),
        ),
      ),
    ),
  )
  const rings = NODES.map((n) =>
    keep(make('circle', { class: n[3] ? 'hn-kr' : 'hn-kb', r: n[2] * 3, fill: 'none', 'stroke-width': 1.2, 'stroke-opacity': 0 }, group('rings'))),
  )
  const pulses: Pulse[] = Array.from({ length: PULSES }, () => ({
    el: keep(make('circle', { class: 'hn-w-f', r: 2.8, 'fill-opacity': 0 }, group('pulses'))),
    on: false,
    e: 0,
    from: 0,
    to: 0,
    start: 0,
    dur: 0,
  }))
  const pointers = group('pointers')
  const marker = [
    {
      dot: keep(make('circle', { class: 'hn-acc-f', r: 4.5, 'fill-opacity': 0 }, pointers)),
      ring: keep(make('circle', { class: 'hn-acc-s', r: 13, fill: 'none', 'stroke-width': 1.2, 'stroke-opacity': 0 }, pointers)),
    },
    {
      dot: keep(make('circle', { class: 'hn-w-f', r: 3.5, 'fill-opacity': 0 }, pointers)),
      ring: keep(make('circle', { class: 'hn-w-s', r: 11, fill: 'none', 'stroke-width': 1.2, 'stroke-opacity': 0 }, pointers)),
    },
  ]

  const phase = NODES.map((_, i) => [i * 1.7, i * 2.3, 0.35 + (i % 5) * 0.06, 0.28 + (i % 4) * 0.07])
  const disp: Point[] = NODES.map(() => [0, 0])
  const pos: Point[] = NODES.map((n) => [n[0], n[1]])
  const flash = new Float32Array(NODES.length)
  const edgeBoost = new Float32Array(EDGES.length)
  const near = new Float32Array(NODES.length)
  let mouseT: Point | null = null
  let mouse: Point | null = null
  let mco = 0
  // The clocks: `clock` runs at the speed setting and only while the loop runs; `flowClock` is real time, as the CSS flow is.
  let clock = 0
  let flowClock = 0
  let last: number | null = null
  let nextSpawn = 0

  // At reduced the flow is drawn here: CSS stops looping animations at that level.
  if (mode === 'reduced') for (const l of lines) l.style.animationName = 'none'

  const toSvg = (e: PointerEvent): Point | null => {
    const m = svg.getScreenCTM()
    if (!m) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return [p.x, p.y]
  }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    mouseT = toSvg(e)
  }
  const onLeave = () => {
    mouseT = null
  }
  section.addEventListener('pointermove', onMove)
  section.addEventListener('pointerleave', onLeave)

  const spawn = (now: number, edge?: number, from?: number) => {
    const p = pulses.find((q) => !q.on)
    if (!p) return
    let e = edge
    let start = from
    if (e == null || start == null) {
      e = Math.floor(Math.random() * EDGES.length)
      start = Math.random() < 0.5 ? EDGES[e][0] : EDGES[e][1]
    }
    const to = EDGES[e][0] === start ? EDGES[e][1] : EDGES[e][0]
    Object.assign(p, { on: true, e, from: start, to, start: now, dur: 1100 + Math.random() * 700 })
  }

  let raf = 0
  let inView = false
  // Nothing runs until the page has loaded and the browser is idle, so the loop never competes with loading.
  let ready = false

  const frame = (now: number) => {
    raf = 0
    if (last != null && now - last < FRAME_MS - 2) {
      raf = requestAnimationFrame(frame)
      return
    }
    const dt = last == null ? 0 : Math.min(now - last, 100)
    last = now
    clock += dt * speed
    flowClock += dt
    const t = clock / 1000

    const demo: Point | null =
      mode === 'on' && autoPointer ? [720 + 600 * Math.sin(t * 0.31), 380 + 270 * Math.sin(t * 0.53 + 0.8)] : null
    if (mouseT) {
      if (!mouse) mouse = [mouseT[0], mouseT[1]]
      mouse[0] += (mouseT[0] - mouse[0]) * 0.3
      mouse[1] += (mouseT[1] - mouse[1]) * 0.3
    }
    mco += ((mouseT ? 1 : 0) - mco) * 0.12
    if (!mouseT && mco < 0.01) {
      mco = 0
      mouse = null
    }
    const P: [Point | null, number][] = [
      [demo, demo ? 1 : 0],
      [mouse, mco],
    ]

    for (let k = 0; k < NODES.length; k++) {
      const n = NODES[k]
      const ph = phase[k]
      const bx = n[0] + Math.sin(t * ph[2] + ph[0]) * 10
      const by = n[1] + Math.cos(t * ph[3] + ph[1]) * 10
      let tx = 0
      let ty = 0
      for (const [p, c] of P) {
        if (!p || !c) continue
        const dx = p[0] - bx
        const dy = p[1] - by
        const d = Math.hypot(dx, dy)
        if (d < 340 && d > 1) {
          const s = Math.pow(1 - d / 340, 2) * 32 * c
          tx += (dx / d) * s
          ty += (dy / d) * s
        }
      }
      const q = disp[k]
      q[0] += (tx - q[0]) * 0.1
      q[1] += (ty - q[1]) * 0.1
      const x = bx + q[0]
      const y = by + q[1]
      pos[k][0] = x
      pos[k][1] = y
      let hot = 0
      let nr = 0
      P.forEach(([p, c], i) => {
        const d = p ? Math.hypot(p[0] - x, p[1] - y) : 9999
        hot = Math.max(hot, (d < 50 ? 1 - d / 50 : 0) * c)
        nr = Math.max(nr, (d < 240 ? 1 - d / 240 : 0) * c)
        set(
          links[i][k],
          p && c ? { x1: p[0], y1: p[1], x2: x, y2: y, 'stroke-opacity': d < 260 ? (1 - d / 260) * 0.75 * c : 0 } : { 'stroke-opacity': 0 },
        )
      })
      near[k] = nr
      const f = Math.max(hot, flash[k])
      set(dots[k], { cx: x, cy: y, r: n[2] * (1 + 0.6 * f), 'fill-opacity': NODE_OPACITY + 0.3 * f })
      set(rings[k], { cx: x, cy: y, r: n[2] * 3 + f * 4, 'stroke-opacity': 0.7 * f })
      flash[k] *= 0.94
    }

    // Signal pulses, at on only.
    if (mode === 'on' && clock > nextSpawn) {
      spawn(clock)
      nextSpawn = clock + 450 + Math.random() * 450
    }
    edgeBoost.fill(0)
    for (const p of pulses) {
      if (!p.on) continue
      const u = (clock - p.start) / p.dur
      if (u >= 1) {
        p.on = false
        flash[p.to] = 1
        set(p.el, { 'fill-opacity': 0 })
        if (Math.random() < 0.6) {
          const opts = adj[p.to].filter((e) => e !== p.e)
          if (opts.length) spawn(clock, opts[Math.floor(Math.random() * opts.length)], p.to)
        }
        continue
      }
      const a = pos[p.from]
      const b = pos[p.to]
      set(p.el, { cx: a[0] + (b[0] - a[0]) * u, cy: a[1] + (b[1] - a[1]) * u, 'fill-opacity': Math.min(1, u * 6, (1 - u) * 6) * 0.95 })
      edgeBoost[p.e] = 0.35
    }

    const flow = (flowClock / FLOW_MS) % 1
    EDGES.forEach(([a, b], i) => {
      const A = pos[a]
      const B = pos[b]
      const ends = { x1: A[0], y1: A[1], x2: B[0], y2: B[1] }
      set(grads[i], ends)
      set(lines[i], { ...ends, 'stroke-opacity': Math.min(1, lineOpacity(i) + Math.max(near[a], near[b]) * 0.4 + edgeBoost[i]) })
      if (mode === 'reduced') {
        lines[i].style.strokeDashoffset = String(lineReversed(i) ? flow * FLOW_LENGTH : FLOW_LENGTH - flow * FLOW_LENGTH)
      }
    })

    P.forEach(([p, c], i) => {
      if (p && c) {
        set(marker[i].dot, { cx: p[0], cy: p[1], 'fill-opacity': 0.9 * c })
        set(marker[i].ring, { cx: p[0], cy: p[1], 'stroke-opacity': 0.4 * c })
      } else {
        set(marker[i].dot, { 'fill-opacity': 0 })
        set(marker[i].ring, { 'stroke-opacity': 0 })
      }
    })

    // The glow shifts a little with the automatic pointer.
    const lead = demo || [720, 380]
    const px = lead[0] - 720
    const py = lead[1] - 380
    if (blobs[0]) blobs[0].style.transform = `translate(${px * 0.04}px,${py * 0.04}px)`
    if (blobs[1]) blobs[1].style.transform = `translate(${-px * 0.03}px,${-py * 0.03}px)`

    raf = requestAnimationFrame(frame)
  }

  // One loop, running only while the hero is on screen and the tab is visible.
  const run = () => {
    if (ready && inView && !document.hidden) {
      if (!raf) {
        last = null
        raf = requestAnimationFrame(frame)
      }
    } else if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }
  const watch = new IntersectionObserver(
    (entries) => {
      inView = entries.some((e) => e.isIntersecting)
      run()
    },
    { threshold: 0 },
  )
  watch.observe(section)
  document.addEventListener('visibilitychange', run)
  let idle: number = 0
  const begin = () => {
    const go = () => {
      ready = true
      run()
    }
    idle = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(go, { timeout: 1500 }) : window.setTimeout(go, 200)
  }
  if (document.readyState === 'complete') begin()
  else window.addEventListener('load', begin, { once: true })

  return () => {
    window.removeEventListener('load', begin)
    if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle)
    window.clearTimeout(idle)
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    watch.disconnect()
    document.removeEventListener('visibilitychange', run)
    section.removeEventListener('pointermove', onMove)
    section.removeEventListener('pointerleave', onLeave)
    for (const el of added) el.remove()
    for (const el of [...grads, ...lines, ...dots]) written.delete(el)
    // Back to the drawing the server sent.
    EDGES.forEach(([a, b], i) => {
      const ends = { x1: NODES[a][0], y1: NODES[a][1], x2: NODES[b][0], y2: NODES[b][1] }
      set(grads[i], ends)
      set(lines[i], { ...ends, 'stroke-opacity': lineOpacity(i) })
      lines[i].style.animationName = ''
      lines[i].style.strokeDashoffset = ''
    })
    NODES.forEach(([x, y, r], k) => set(dots[k], { cx: x, cy: y, r, 'fill-opacity': NODE_OPACITY }))
    for (const b of blobs) b.style.transform = ''
  }
}

/**
 * The moving part of Hero (network). Renders nothing: it finds its block's
 * drawing by the instance id and animates it in place. Nothing starts until
 * the motion level is known, and at off nothing moves.
 */
export const NetworkStage: React.FC<{
  instance: string
  motion?: MotionSetting | null
  speed?: string | null
  autoPointer: boolean
}> = ({ instance, motion, speed, autoPointer }) => {
  const level = useMotionLevel(motion)
  const pace = speedOf(speed)

  useEffect(() => {
    const section = document.querySelector<HTMLElement>(`[data-hn="${CSS.escape(instance)}"]`)
    const svg = section?.querySelector<SVGSVGElement>('svg.hn-net')
    if (!section || !svg || typeof IntersectionObserver === 'undefined') return
    // The first client render reports "on" before the visitor's reduced-motion
    // preference is read (motion/context.ts). Read it here too, so nothing
    // starts, even for one render, for a visitor who gets "off".
    const mode = window.matchMedia(REDUCE).matches ? 'off' : level
    if (mode === 'off') return
    return animate(section, svg, { mode, speed: pace, autoPointer })
  }, [instance, level, pace, autoPointer])

  return null
}
