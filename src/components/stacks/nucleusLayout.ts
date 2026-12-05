/**
 * The map's center: an atom nucleus whose glow blends every stack's color,
 * with one electron per stack on two or three tilted rings. Pure: no React,
 * no DOM, so tests import it. Drawing is in Nucleus.tsx; motion is CSS
 * transforms only (theme/stacks.css).
 */
import type { StackColor } from '@/types/stack'

/** The box the rings fit in, and the core button, in px. */
export const NUCLEUS_BOX = 236
export const NUCLEUS_CORE = 104
/** The caption under the core, in px below the center. Clear of every ring. */
export const NUCLEUS_CAPTION_TOP = 78

/** "12 items", "1 item", "No items yet". */
export function itemCountLabel(count: number): string {
  if (count <= 0) return 'No items yet'
  return count === 1 ? '1 item' : `${count} items`
}

export function stackColorVar(color: StackColor): string {
  return `var(--st-c-${color})`
}

/**
 * The core's fill. One stack is its color; several are a conic sweep through
 * each color and back to the first, which the core blurs into a soft blend.
 * With no stacks the core is lemon, the library's own color.
 */
export function nucleusFill(colors: readonly StackColor[]): string {
  if (colors.length === 0) return 'var(--st-lemon)'
  if (colors.length === 1) return stackColorVar(colors[0])
  const stops = [...colors, colors[0]].map(stackColorVar)
  return `conic-gradient(from 200deg, ${stops.join(', ')})`
}

export interface Ring {
  /** Half-width and half-height of the ellipse, in px. */
  rx: number
  ry: number
  /** Degrees the ring is turned on the page. */
  tilt: number
}

/**
 * Two crossed rings and a flat third. Kept low (at most about 70px above and
 * below the center) so the caption under the core and the bench items
 * around it never meet an electron.
 */
const RINGS: readonly Ring[] = [
  { rx: 104, ry: 32, tilt: -34 },
  { rx: 104, ry: 32, tilt: 34 },
  { rx: 114, ry: 28, tilt: 0 },
]

/** How far a ring reaches above (and below) the center, in px. */
export function ringReach({ rx, ry, tilt }: Ring): number {
  const t = (tilt * Math.PI) / 180
  return Math.hypot(rx * Math.sin(t), ry * Math.cos(t))
}

/** Two rings for one or two stacks (or none), three from three stacks up. */
export function nucleusRings(stackCount: number): Ring[] {
  return stackCount >= 3 ? [...RINGS] : [RINGS[0], RINGS[1]]
}

export interface Electron {
  ring: number
  color: StackColor
  /** Seconds for one full orbit. */
  period: number
  /** Clockwise on screen (before the ring's tilt) or the other way. */
  reverse: boolean
  /** Negative animation delays, in seconds, for the x and y halves. */
  delayX: number
  delayY: number
  /** Where it rests when motion is reduced (and before the CSS loads). */
  x: number
  y: number
}

/**
 * One electron per stack, in that stack's color. Stacks share rings in turn,
 * every electron has its own speed (11 to about 30 seconds an orbit), and
 * neighbours on one ring start far apart.
 *
 * The motion: an outer wrapper slides x from -rx to rx and back with a
 * sine-shaped ease, an inner one does the same for y a quarter orbit later,
 * so together they trace the ellipse with transforms alone. The rest
 * position is the same formula at time zero, so reduced motion shows a
 * still frame with every electron on its ring.
 */
export function nucleusElectrons(colors: readonly StackColor[]): Electron[] {
  const rings = nucleusRings(colors.length)
  return colors.map((color, index) => {
    const ring = index % rings.length
    const { rx, ry } = rings[ring]
    const lap = Math.floor(index / rings.length)
    const period = 11 + ((index * 7) % 12) + lap * 3.5
    const reverse = index % 2 === 1
    // One sweep (x from one side to the other) takes half an orbit.
    const half = period / 2
    // Start each electron at its own angle around the ring.
    const angle = ((index * 137.5 + 40) % 360) * (Math.PI / 180)
    // x(t) = -rx cos(pi (t + p) / half); choose p so x(0) = rx cos(angle).
    const p = (half * (Math.PI - angle)) / Math.PI
    const phase = ((p % period) + period) % period
    const yShift = reverse ? 1.5 * half : 0.5 * half
    const round = (value: number) => Math.round(value * 1000) / 1000
    const x = -rx * Math.cos((Math.PI * phase) / half)
    const y = (reverse ? -ry : ry) * Math.sin((Math.PI * phase) / half)
    return {
      ring,
      color,
      period: round(period),
      reverse,
      delayX: round(-phase),
      delayY: round(-((phase + yShift) % period)),
      x: round(x),
      y: round(y),
    }
  })
}
