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
  col: number
}

export interface FieldGeom { size: number; loop: number; ncols: number; colW: number; colMul: number[]; slots: Slot[] }

/** a ball's size for an area: big for a finger, never bigger than a sixth of the long side */
export const ballSize = (w: number, h: number): number => Math.round(Math.max(64, Math.min(140, Math.min(w, h) * 0.2, Math.max(w, h) / 6)))

/** the part of a ball's loop that is below the screen: a new ball waits here, out of sight, and then floats up (px) */
const hideBelow = (size: number) => Math.round(size * 3.2)

export function layoutBalls(keys: string[], w: number, h: number, rng: Rng, size = ballSize(w, h)): FieldGeom {
  const n = keys.length
  const ncols = Math.max(1, Math.min(n, Math.floor(w / (size * 1.3))))
  const colW = w / ncols
  const loop = h + size + hideBelow(size)
  // balls of one column: spread evenly along the loop, so two are always at least loop / rows apart (more than one ball)
  const rows = Math.ceil(n / ncols)
  const colMul = Array.from({ length: ncols }, () => 0.9 + rng() * 0.2)
  // at the start every ball is on the screen: the balls of a column are spread over the screen (if there is room for a ball and
  // a sixth between two), each column starts a little higher or lower than the next (no straight row, rule)
  const hide = hideBelow(size)
  const inCol = (c: number) => Math.floor((n - 1 - c) / ncols) + 1
  const stepOf = (c: number) => Math.max(h - size, size) / inCol(c)
  const roomy = Array.from({ length: ncols }, (_, c) => stepOf(c) >= size * 1.2)
  // the columns start at evenly spread heights, in a shuffled order (so two columns never start level)
  const spread = Array.from({ length: ncols }, (_, c) => c)
  for (let i = spread.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [spread[i], spread[j]] = [spread[j], spread[i]] }
  const colOff = Array.from({ length: ncols }, (_, c) => (roomy[c] ? hide + ((spread[c] + 0.1 + rng() * 0.8) / ncols) * stepOf(c) : rng() * loop))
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
      offset: colOff[col] + row * (roomy[col] ? stepOf(col) : loop / rows),
      mul: colMul[col],
      col,
    }
  })
  return { size, loop, ncols, colW, colMul, slots }
}

/** how far a ball has travelled along its loop when the base distance is `dist` (px) */
export const travelledOf = (g: FieldGeom, s: Slot, dist: number): number => (((dist * s.mul + s.offset) % g.loop) + g.loop) % g.loop
/** the least vertical gap between two balls of one column: a ball and a little air */
const minGap = (g: FieldGeom) => g.size * 1.05

/**
 * Adds balls to a running field (the balls that are on it do not move or jump). Each new ball enters from the bottom in the
 * column where there is room, so it never touches another ball; with no room anywhere it takes the biggest gap that exists.
 * `dist` is the field's base distance now (px), the same that positions are drawn with.
 */
export function addBalls(g: FieldGeom, keys: string[], dist: number, rng: Rng): FieldGeom {
  const slots = [...g.slots]
  const circ = (a: number, b: number) => { const d = Math.abs(a - b) % g.loop; return Math.min(d, g.loop - d) }
  for (const [idx, key] of keys.entries()) {
    // a new ball waits below the screen edge (`delay` px below it) and floats up from there: never in the middle of the screen
    // or at the top. Balls added together wait a different time (and a little jitter): never a straight row (rule)
    const hide = hideBelow(g.size)
    const firstDelay = Math.min(hide, idx * g.size * 0.75 + rng() * g.size * 0.3)
    interface Cand { col: number; at: number; gap: number; count: number }
    const cands: Cand[] = []
    for (let col = 0; col < g.ncols; col++) {
      const here = slots.filter((x) => x.col === col).map((x) => travelledOf(g, x, dist))
      // the entry points of the column: the wanted delay, then later ones (every 0.35 ball), all below the screen
      for (let delay = firstDelay; delay <= hide; delay += g.size * 0.2) {
        const at = hide - delay // travelled = hide is the screen's bottom edge
        cands.push({ col, at, gap: here.length ? Math.min(...here.map((v) => circ(v, at))) : g.loop, count: here.length })
      }
    }
    const roomy = cands.filter((c) => c.gap >= minGap(g))
    // the earliest entry that has room, in the emptiest column; with no room anywhere: the biggest gap (still below the screen)
    const best = roomy.length
      ? roomy.sort((x, y) => y.at - x.at || x.count - y.count)[0]
      : cands.sort((x, y) => y.gap - x.gap)[0]
    const colSlot = slots.find((x) => x.col === best.col)
    const mul = colSlot?.mul ?? g.colMul[best.col]
    const amp = Math.max(0, Math.min(16, (g.colW - g.size * 1.3) / 2))
    slots.push({
      key, cx: (best.col + 0.5) * g.colW, amp, freq: 0.6 + rng() * 0.6, phase: rng() * Math.PI * 2,
      offset: (((best.at - dist * mul) % g.loop) + g.loop) % g.loop, mul, col: best.col,
    })
  }
  return { ...g, slots }
}

/** the same field without these balls */
export const removeBalls = (g: FieldGeom, keys: Set<string>): FieldGeom => ({ ...g, slots: g.slots.filter((x) => !keys.has(x.key)) })

/** the ball's top-left corner at time `t` (s), when the field has moved `dist` px (the speed, added up frame by frame) */
export function ballPosAt(g: FieldGeom, s: Slot, t: number, dist: number, h: number): { x: number; y: number } {
  return { x: s.cx - g.size / 2 + Math.sin(t * s.freq + s.phase) * s.amp, y: h + hideBelow(g.size) - travelledOf(g, s, dist) }
}

/** the same at a steady `speed` (screen heights per second) */
export const ballPos = (g: FieldGeom, s: Slot, t: number, speed: number, h: number) => ballPosAt(g, s, t, t * speed * h, h)
