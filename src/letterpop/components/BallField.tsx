// The drifting balls of the pop rounds (popName, popSound, otherCase, and the draw modes' target ball). The positions come
// from field.ts; this component moves the elements by transform on each frame and sends a tap on a ball at once (finger
// down: a moving target is hard to hit, rule). A popped ball bursts where it was; a wrong one shakes and fades.
import { useEffect, useMemo, useRef } from 'react'
import type { Ball as BallData } from '../logic/rounds'
import { ballPos, layoutBalls } from '../field'
import { TEST_HOOKS } from '../testHooks'
import { Ball } from './Ball'

export interface BallFieldProps {
  balls: BallData[]
  roundNo: number
  speed: number
  paused: boolean
  popped: string[]
  burst: string[]
  hint: boolean
  width: number
  height: number
  onPop: (key: string) => void
}

export function BallField({ balls, roundNo, speed, paused, popped, burst, hint, width, height, onPop }: BallFieldProps) {
  const geom = useMemo(() => {
    // a stable layout for the round (the same random numbers on every render of it)
    let a = (roundNo * 2654435761) >>> 0
    const rng = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    return layoutBalls(balls.map((b) => b.key), width, height, rng)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundNo, width, height])
  const els = useRef<Record<string, HTMLDivElement | null>>({})
  const live = useRef({ paused, speed, gone: new Set<string>() })
  live.current.paused = paused
  live.current.speed = speed
  live.current.gone = new Set([...popped, ...burst])

  useEffect(() => {
    let t = 0
    let last = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (!live.current.paused) t += dt
      for (const s of geom.slots) {
        const el = els.current[s.key]
        if (!el || live.current.gone.has(s.key)) continue
        const p = ballPos(geom, s, t, live.current.speed, height)
        el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [geom, height])

  return (
    <div className="lp-field" style={{ width, height }}>
      {balls.map((b) => {
        const state = popped.includes(b.key) ? 'popped' : burst.includes(b.key) ? 'burst' : undefined
        return (
          <div key={`${roundNo}-${b.key}`} ref={(el) => { els.current[b.key] = el }} className="lp-slot" data-ball={b.key} data-item={b.item} data-state={state}
            data-hint={hint && b.right && !state ? '' : undefined} data-right={TEST_HOOKS ? String(b.right) : undefined}
            onPointerDown={(e) => { e.preventDefault(); onPop(b.key) }}>
            <Ball text={b.text} size={geom.size} />
          </div>
        )
      })}
    </div>
  )
}
