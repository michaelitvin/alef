// The drifting balls of the pop rounds (popName, popSound, otherCase, and the draw modes' target ball). The positions come
// from field.ts; this component moves the elements by transform on each frame and sends a tap on a ball at once (finger
// down: a moving target is hard to hit, rule). A popped ball bursts where it was; a wrong one shakes and fades.
// The field goes on from round to round (`fieldNo` stays): balls that are left keep floating where they are, balls that are
// gone are dropped, and new ones come up from the bottom edge. A new `fieldNo` (another kind of round, a new size) lays it out again.
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Ball as BallData } from '../logic/rounds'
import { addBalls, ballPosAt, ballSize, layoutBalls, removeBalls, type FieldGeom } from '../field'
import { TEST_HOOKS } from '../testHooks'
import { Ball } from './Ball'

export interface BallFieldProps {
  balls: BallData[]
  fieldNo: number
  speed: number
  paused: boolean
  popped: string[]
  burst: string[]
  hint: boolean
  width: number
  height: number
  onPop: (key: string) => void
}

/** small seeded random numbers: the same field number gives the same layout */
function seededRng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export function BallField({ balls, fieldNo, speed, paused, popped, burst, hint, width, height, onPop }: BallFieldProps) {
  const els = useRef<Record<string, HTMLDivElement | null>>({})
  const geom = useRef<FieldGeom | null>(null)
  const laidOut = useRef({ fieldNo: -1, width: 0, height: 0 })
  const clock = useRef({ t: 0, dist: 0, adds: 0 })
  const live = useRef({ paused, speed, gone: new Set<string>() })
  live.current.paused = paused
  live.current.speed = speed
  live.current.gone = new Set([...popped, ...burst])

  const place = () => {
    const g = geom.current
    if (!g) return
    for (const s of g.slots) {
      const el = els.current[s.key]
      if (!el || live.current.gone.has(s.key)) continue
      const p = ballPosAt(g, s, clock.current.t, clock.current.dist, height)
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
    }
  }

  // follow the balls of the round: lay out a new field, or add the new balls to the one that is running
  const keysNow = balls.map((b) => b.key).join(',')
  useLayoutEffect(() => {
    const l = laidOut.current
    if (!geom.current || l.fieldNo !== fieldNo || l.width !== width || l.height !== height) {
      clock.current.dist = 0
      geom.current = layoutBalls(balls.map((b) => b.key), width, height, seededRng(fieldNo + 1))
      laidOut.current = { fieldNo, width, height }
    } else {
      const have = new Set(geom.current.slots.map((s) => s.key))
      const want = new Set(balls.map((b) => b.key))
      const gone = new Set([...have].filter((k) => !want.has(k)))
      if (gone.size) geom.current = removeBalls(geom.current, gone)
      const added = balls.map((b) => b.key).filter((k) => !have.has(k))
      if (added.length) geom.current = addBalls(geom.current, added, clock.current.dist, seededRng(fieldNo * 1000 + ++clock.current.adds))
    }
    place()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keysNow, fieldNo, width, height])

  useEffect(() => {
    let last = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (!live.current.paused) {
        clock.current.t += dt
        clock.current.dist += dt * live.current.speed * height
      }
      place()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height])

  const size = ballSize(width, height)
  return (
    <div className="lp-field" style={{ width, height }}>
      {balls.map((b) => {
        const state = popped.includes(b.key) ? 'popped' : burst.includes(b.key) ? 'burst' : undefined
        return (
          <div key={b.key} ref={(el) => { els.current[b.key] = el }} className="lp-slot" data-ball={b.key} data-item={b.item} data-state={state}
            data-hint={hint && b.right && !state ? '' : undefined} data-right={TEST_HOOKS ? String(b.right) : undefined}
            style={{ transform: `translate3d(0, ${height}px, 0)` }}
            onPointerDown={(e) => { e.preventDefault(); onPop(b.key) }}>
            <Ball text={b.text} size={size} />
          </div>
        )
      })}
    </div>
  )
}
