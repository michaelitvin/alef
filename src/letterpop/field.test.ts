import { describe, expect, it } from 'vitest'
import { seeded } from './testkit'
import { addBalls, ballPos, ballPosAt, ballSize, layoutBalls, removeBalls } from './field'

const SHAPES: [string, number, number][] = [['phone upright', 390, 520], ['phone on its side', 740, 300], ['tablet', 1024, 560], ['narrow strip', 300, 400]]

describe('the drifting balls', () => {
  it.each(SHAPES)('never overlap, on a %s, at the fastest speed', (_n, w, h) => {
    for (let seed = 1; seed <= 12; seed++) {
      const rng = seeded(seed)
      for (const count of [3, 4, 5, 6]) {
        const g = layoutBalls(Array.from({ length: count }, (_, i) => `b${i}`), w, h, rng)
        for (let t = 0; t < 120; t += 0.37) {
          const pos = g.slots.map((s) => ballPos(g, s, t, 0.1, h))
          for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
            const gap = Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y)
            expect(gap, `${count} balls, seed ${seed}, t ${t}`).toBeGreaterThanOrEqual(g.size * 0.95)
          }
        }
      }
    }
  })
  it('keeps every ball big enough for a finger', () => {
    for (const [, w, h] of SHAPES) expect(ballSize(w, h)).toBeGreaterThanOrEqual(64)
  })
  it('lets a ball that leaves at the top come back from the bottom', () => {
    const g = layoutBalls(['a'], 800, 500, seeded(1))
    const ys = Array.from({ length: 400 }, (_, i) => ballPos(g, g.slots[0], i * 0.25, 0.1, 500).y)
    expect(Math.min(...ys)).toBeLessThan(0)
    expect(Math.max(...ys)).toBeGreaterThan(500 - g.size)
  })
  it.each(SHAPES)('adds balls to a running field without a touch, on a %s', (_n, w, h) => {
    for (let seed = 1; seed <= 10; seed++) {
      const rng = seeded(seed)
      let g = layoutBalls(['a', 'b', 'c', 'd', 'e', 'f'], w, h, rng)
      let dist = 0
      // three "rounds": a few balls leave, others come in, time passes
      for (let round = 0; round < 3; round++) {
        dist += 9 * 0.07 * h
        g = removeBalls(g, new Set(g.slots.slice(0, 3).map((s) => s.key)))
        g = addBalls(g, [`n${round}a`, `n${round}b`, `n${round}c`], dist, rng)
        expect(g.slots).toHaveLength(6)
        for (let d = 0; d < 6 * h; d += 11) {
          const t = d / (0.07 * h)
          const pos = g.slots.map((s) => ballPosAt(g, s, t, dist + d, h))
          for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
            expect(Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y), `seed ${seed}, round ${round}, d ${d}`).toBeGreaterThanOrEqual(g.size * 0.95)
          }
        }
      }
    }
  })
  it('does not move the balls that are already on the field when it adds one', () => {
    const g = layoutBalls(['a', 'b', 'c'], 800, 500, seeded(2))
    const g2 = addBalls(g, ['d'], 1234, seeded(3))
    for (const s of g.slots) expect(ballPosAt(g2, g2.slots.find((x) => x.key === s.key)!, 50, 1234, 500)).toEqual(ballPosAt(g, s, 50, 1234, 500))
  })
  it('puts every new ball below the screen at the start, however many come at once', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = layoutBalls(['a', 'b', 'c'], 600, 500, seeded(seed))
      const dist = seed * 137
      const g2 = addBalls(g, ['n1', 'n2', 'n3'], dist, seeded(seed + 50))
      for (const key of ['n1', 'n2', 'n3']) expect(ballPosAt(g2, g2.slots.find((x) => x.key === key)!, 0, dist, 500).y, `seed ${seed}`).toBeGreaterThanOrEqual(500)
    }
  })
  it('lets a new ball come up from the bottom edge', () => {
    const g = layoutBalls(['a', 'b'], 800, 500, seeded(2))
    const g2 = addBalls(g, ['n'], 700, seeded(4))
    const y = ballPosAt(g2, g2.slots.find((x) => x.key === 'n')!, 10, 700, 500).y
    expect(y).toBeGreaterThanOrEqual(500 - g.size)
  })
})
