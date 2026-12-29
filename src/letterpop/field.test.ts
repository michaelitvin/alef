import { describe, expect, it } from 'vitest'
import { seeded } from './testkit'
import { ballPos, ballSize, layoutBalls } from './field'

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
})
