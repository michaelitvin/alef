// A choice he can drag to where it goes (the pot, the next rung, the door) or tap. A tap answers on finger-up, because
// finger-down starts a drag; a drag answers only when he lets go over the drop zone, and otherwise the choice flies back.
// The demo moves the choice with the hand (rule): `demo` is the fraction of the way to `to`.
import { createContext, useContext, useState, type ReactNode } from 'react'
import { toStage } from './screens/Stage'
import { leadLegs } from './DemoHand'

const MOVE_PX = 20

/**
 * Finger-down on an answer (or the pen down on a drawing screen): the run is told at once, so that a hint that shows goes
 * away before the drag or the tap ends (rule: a hint goes away when the child acts). Unset outside a run (the gallery).
 */
export const TouchAnswer = createContext<((by: 'answer' | 'pen') => void) | null>(null)
export const useTouchAnswer = () => useContext(TouchAnswer)

/**
 * The demo's transform: the choice moves with the hand (t 0..1). With `s` (the plate that hovers over the English box row)
 * it also shrinks about its middle `at`, and it moves first up or down to the row's height, then across: the straight way
 * would drag it over the row's boxes.
 */
export function demoTransform(d: { t: number; dx: number; dy: number; s?: number; at?: { x: number; y: number } }): string {
  if (d.s === undefined || !d.at) return `translate(${d.dx * d.t} ${d.dy * d.t})`
  const l = leadLegs(d.t)
  return `translate(${d.dx * l.x} ${d.dy * l.y}) translate(${d.at.x} ${d.at.y}) scale(${1 + (d.s - 1) * d.t}) translate(${-d.at.x} ${-d.at.y})`
}

export function DragPick(p: {
  enabled: boolean
  /** the drop zone, in stage coordinates of the finger */
  inZone: (q: { x: number; y: number }) => boolean
  /** the pick: a drop gives the finger's stage point where he let go, a tap none */
  onPick: (q?: { x: number; y: number }) => void
  children: ReactNode
  /** demo: how far (0–1) the choice has moved from its place toward `to` (dx, dy in stage units) */
  demo?: { t: number; dx: number; dy: number; /** the end scale about `at` (the plate's middle), reached with t; default 1 */ s?: number; at?: { x: number; y: number } }
  attrs?: Record<string, string>
  /** the drag: the finger's stage point while the choice is held (from finger-down), null when it is let go or cancelled */
  onDrag?: (q: { x: number; y: number } | null) => void
}) {
  const touch = useTouchAnswer()
  const [d, setD] = useState<{ id: number; sx: number; sy: number; dx: number; dy: number; moved: boolean } | null>(null)
  const at = (e: React.PointerEvent) => toStage(e.currentTarget as Element, e.clientX, e.clientY)
  const tx = d ? `translate(${d.dx} ${d.dy})` : p.demo ? demoTransform(p.demo) : undefined
  return (
    <g {...p.attrs} transform={tx} style={{ cursor: p.enabled ? 'grab' : 'default' }}
      onPointerDown={(e) => {
        if (!p.enabled) return
        e.preventDefault()
        ;(e.target as Element).setPointerCapture?.(e.pointerId)
        const q = at(e)
        setD({ id: e.pointerId, sx: q.x, sy: q.y, dx: 0, dy: 0, moved: false })
        p.onDrag?.(q)
        touch?.('answer')
      }}
      onPointerMove={(e) => {
        if (!d || d.id !== e.pointerId) return
        const q = at(e)
        const dx = q.x - d.sx
        const dy = q.y - d.sy
        setD({ ...d, dx, dy, moved: d.moved || Math.hypot(dx, dy) > MOVE_PX })
        p.onDrag?.(q)
      }}
      onPointerUp={(e) => {
        if (!d || d.id !== e.pointerId) return
        const q = at(e)
        const moved = d.moved || Math.hypot(q.x - d.sx, q.y - d.sy) > MOVE_PX
        setD(null)
        p.onDrag?.(null)
        if (!moved || p.inZone(q)) p.onPick(moved ? q : undefined)
      }}
      onPointerCancel={() => { setD(null); p.onDrag?.(null) }}>
      {p.children}
    </g>
  )
}
