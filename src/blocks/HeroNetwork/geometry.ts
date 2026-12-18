/**
 * The network in Hero (network), copied from the approved design
 * (docs/reference/network-hero-demo.html). Shared by the server drawing
 * (Component.tsx) and the animation (NetworkStage.tsx), so both draw the
 * same nodes and lines.
 */

/** The drawing's own coordinates. The SVG covers the hero (xMidYMid slice). */
export const VIEW = { w: 1440, h: 760 } as const

/** A node: x, y, radius, and colour (0 navy, 1 crimson). */
export type NetworkNode = readonly [x: number, y: number, r: number, colour: 0 | 1]

export const NODES: readonly NetworkNode[] = [
  [86, 142, 3.5, 0],
  [317, 246, 5, 1],
  [589, 121, 6.5, 0],
  [250, 420, 5, 1],
  [57, 497, 5, 0],
  [585, 640, 4.5, 0],
  [905, 188, 5, 1],
  [1168, 398, 6, 1],
  [1181, 111, 5, 0],
  [1392, 236, 5.5, 1],
  [1241, 528, 5.5, 0],
  [1412, 455, 4.5, 1],
]

/** The lines, as pairs of node indexes. */
export const EDGES: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 6],
  [2, 5],
  [2, 7],
  [1, 3],
  [1, 5],
  [3, 4],
  [3, 5],
  [5, 7],
  [6, 8],
  [6, 7],
  [8, 9],
  [8, 10],
  [7, 10],
  [10, 11],
]

/** A line's resting opacity: every third line, from the first, is brighter. */
export const lineOpacity = (i: number): number => (i % 3 ? 0.48 : 0.62)

/** Every second line flows the other way. */
export const lineReversed = (i: number): boolean => i % 2 === 1

/** A node's resting fill opacity. */
export const NODE_OPACITY = 0.7

/** One length of the line dash pattern (6 on, 5 off) twice over: the flow moves this far per loop. */
export const FLOW_LENGTH = 22

/** How long one loop of the line flow takes, in ms. */
export const FLOW_MS = 2000

/** The speed setting's multiplier on every time-based value. */
export const SPEED = { slower: 0.7, normal: 1, faster: 1.3 } as const

export const speedOf = (speed: string | null | undefined): number =>
  speed && speed in SPEED ? SPEED[speed as keyof typeof SPEED] : 1
