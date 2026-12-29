// Where the drifting balls are: pure geometry, no DOM. Balls rise like bubbles in their own columns; a ball that leaves the
// top comes back from the bottom, so a right ball is never lost. Each column has its own speed factor and a start offset
// (no straight row, rule); two balls of one column keep the same speed, so they never meet; neighbouring columns are
// further apart than a ball and its wobble. A test checks that no two balls overlap, at each screen shape.
import type { Rng } from '../shared/adaptive'

export interface Slot {
  key: string
  /** the ball's centre column x, and its own wobble */
  cx: number
  amp: number
  freq: number
  phase: number
  /** the start offset along the loop (px) and the speed factor of its column */
  offset: number
  mul: number
}

export interface FieldGeom { size: number; loop: number; slots: Slot[] }

/** a ball's size for an area: big for a finger, never bigger than a sixth of the long side */
export const ballSize = (w: number, h: number): number => Math.round(Math.max(64, Math.min(140, Math.min(w, h) * 0.2, Math.max(w, h) / 6)))

export function layoutBalls(keys: string[], w: number, h: number, rng: Rng, size = ballSize(w, h)): FieldGeom {
  const n = keys.length
  const ncols = Math.max(1, Math.min(n, Math.floor(w / (size * 1.3))))
  const colW = w / ncols
  const loop = h + 2 * size
  // balls of one column: spread evenly along the loop, so two are always at least loop / rows apart (more than one ball)
  const rows = Math.ceil(n / ncols)
  const colMul = Array.from({ length: ncols }, () => 0.9 + rng() * 0.2)
  const colOff = Array.from({ length: ncols }, () => rng() * loop)
  const order = keys.map((k, i) => ({ k, i }))
  const slots = order.map(({ k, i }): Slot => {
    const col = i % ncols
    const row = Math.floor(i / ncols)
    return {
      key: k,
      cx: (col + 0.5) * colW,
      // the wobble keeps a gap of at least 0.3 ball to the next column
      amp: Math.max(0, Math.min(16, (colW - size * 1.3) / 2)),
      freq: 0.6 + rng() * 0.6,
      phase: rng() * Math.PI * 2,
      offset: colOff[col] + (row * loop) / rows,
      mul: colMul[col],
    }
  })
  return { size, loop, slots }
}

/** the ball's top-left corner at time `t` (s) at `speed` (screen heights per second) */
export function ballPos(g: FieldGeom, s: Slot, t: number, speed: number, h: number): { x: number; y: number } {
  const travelled = (t * speed * s.mul * h + s.offset) % g.loop
  return { x: s.cx - g.size / 2 + Math.sin(t * s.freq + s.phase) * s.amp, y: h + g.size - travelled - g.size }
}
