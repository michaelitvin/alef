// Match pairs: big and little balls rest on the screen and bob a little; he drags one onto its partner and they join. A drop
// on another ball is judged by the controller (`onMerge`); a ball dropped anywhere else, or on a wrong ball, flies back.
import { useMemo, useRef, useState } from 'react'
import type { Ball as BallData } from '../logic/rounds'
import { ballSize } from '../field'
import { Ball } from './Ball'

export interface MatchFieldProps { balls: BallData[]; matched: string[]; hint: boolean; roundNo: number; width: number; height: number; onMerge: (a: string, b: string) => void }

export function MatchField({ balls, matched, hint, roundNo, width, height, onMerge }: MatchFieldProps) {
  const size = ballSize(width, height)
  // a loose grid, each ball a little off its cell (no straight rows, rule)
  const cells = useMemo(() => {
    const cols = Math.max(2, Math.min(4, Math.floor(width / (size * 1.5))))
    const rows = Math.ceil(balls.length / cols)
    let a = (roundNo * 2654435761) >>> 0
    const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    return balls.map((b, i) => {
      const c = i % cols, r = Math.floor(i / cols)
      const jx = (rnd() - 0.5) * Math.max(0, width / cols - size * 1.15) * 0.5
      const jy = (rnd() - 0.5) * Math.max(0, height / rows - size * 1.15) * 0.5
      return { key: b.key, x: (c + 0.5) * (width / cols) - size / 2 + jx, y: (r + 0.5) * (height / rows) - size / 2 + jy }
    })
  }, [balls, roundNo, width, height, size])
  const [drag, setDrag] = useState<{ key: string; dx: number; dy: number } | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const done = (b: BallData) => matched.includes(b.item)

  const down = (key: string) => (e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, y: e.clientY }
    setDrag({ key, dx: 0, dy: 0 })
  }
  const move = (e: React.PointerEvent) => {
    if (!drag || !start.current) return
    setDrag({ key: drag.key, dx: e.clientX - start.current.x, dy: e.clientY - start.current.y })
  }
  const up = () => {
    if (!drag) return
    const me = cells.find((c) => c.key === drag.key)!
    const cx = me.x + size / 2 + drag.dx, cy = me.y + size / 2 + drag.dy
    // the nearest other ball whose centre is within a ball's size
    let best: { key: string; d: number } | null = null
    for (const c of cells) {
      if (c.key === drag.key) continue
      const d = Math.hypot(c.x + size / 2 - cx, c.y + size / 2 - cy)
      if (d < size * 0.9 && (!best || d < best.d)) best = { key: c.key, d }
    }
    setDrag(null)
    start.current = null
    if (best) onMerge(drag.key, best.key)
  }

  return (
    <div ref={root} className="lp-field lp-match" style={{ width, height }}>
      {balls.map((b, i) => {
        const c = cells[i]
        const d = drag?.key === b.key ? drag : null
        return (
          <div key={`${roundNo}-${b.key}`} className="lp-slot lp-rest" data-ball={b.key} data-item={b.item} data-state={done(b) ? 'joined' : undefined}
            data-hint={hint && !done(b) ? '' : undefined} data-drag={d ? '' : undefined}
            style={{ transform: `translate3d(${c.x + (d?.dx ?? 0)}px, ${c.y + (d?.dy ?? 0)}px, 0)`, transition: d ? 'none' : 'transform .25s ease-out', zIndex: d ? 5 : 1, animationDelay: `${(i * 0.37) % 1.6}s` }}
            onPointerDown={done(b) ? undefined : down(b.key)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <Ball text={b.text} size={size} />
          </div>
        )
      })}
    </div>
  )
}
