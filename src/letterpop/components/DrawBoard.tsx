// The writing board of the trace and draw modes. Four lines (top, middle, base, descender); he writes the letter with a
// finger. The check is the project's letter checker (spellquest/logic/recognizer.ts) on the Latin strokes of the English
// course: forgiving of wobble, size and place; it judges the start, the direction, the order and the rough shape.
// Trace shows the letter as a dotted outline with its start marked; draw shows only the lines, and the outline appears
// after a few strokes that did not fit (the hint). The dots of i and j are not asked: the dot is a tap, not the letter.
import { useEffect, useMemo, useRef, useState } from 'react'
import { LetterChecker, splitMarks } from '../../spellquest/logic/recognizer'
import type { Pt } from '../../spellquest/data/strokes'
import { isMark, latinStrokesOf, BASE, DESC, MID, TOP } from '../../spellquest/english/data/strokes'
import { TEST_HOOKS } from '../testHooks'

export interface DrawBoardProps {
  /** the letter as it is written: 'b' or 'B' */
  letter: string
  /** trace: the outline shows from the start */
  trace: boolean
  /** draw: the outline shows after this many wrong strokes (the controller counts) */
  showOutline: boolean
  width: number
  height: number
  roundNo: number
  onWrong: () => void
  onDone: () => void
}

interface Placed { pts: Pt[]; ok: boolean }

export function DrawBoard({ letter, trace, showOutline, width, height, roundNo, onWrong, onDone }: DrawBoardProps) {
  const def = useMemo(() => splitMarks(latinStrokesOf(letter), isMark).body, [letter])
  const checker = useRef<LetterChecker | null>(null)
  const [strokes, setStrokes] = useState<Placed[]>([])
  const [live, setLive] = useState<Pt[] | null>(null)
  /** the stroke being drawn: a ref, because a finger sends many moves between two renders */
  const liveRef = useRef<Pt[] | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { checker.current = new LetterChecker(def); liveRef.current = null; setStrokes([]); setLive(null) }, [def, roundNo])

  // the letter's unit is the distance from the top line to the base line
  const pad = 16
  const unit = Math.min((height - pad * 2) / (DESC + 0.25), (width - pad * 2) / ((def.w ?? 0.7) + 0.4) )
  const ox = (width - def.w * unit) / 2
  const oy = (height - (DESC - TOP) * unit) / 2
  const toPx = (p: Pt): Pt => [ox + p[0] * unit, oy + p[1] * unit]
  const toUnits = (x: number, y: number): Pt => [(x - ox) / unit, (y - oy) / unit]
  const y = (u: number) => oy + u * unit

  const point = (e: React.PointerEvent): Pt => {
    const r = box.current!.getBoundingClientRect()
    return toUnits(e.clientX - r.left, e.clientY - r.top)
  }
  const down = (e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    liveRef.current = [point(e)]
    setLive(liveRef.current)
  }
  const move = (e: React.PointerEvent) => {
    if (!liveRef.current) return
    liveRef.current = [...liveRef.current, point(e)]
    setLive(liveRef.current)
  }
  const up = () => {
    const pts = liveRef.current
    if (!pts) return
    liveRef.current = null
    setLive(null)
    if (pts.length < 3) return
    const c = checker.current!
    const v = c.add(pts)
    if (TEST_HOOKS) console.info('lp-verdict', letter, v.kind, 'why' in v ? v.why : '', 'pts', pts.length)
    if (v.kind === 'wrong') { setStrokes((s) => [...s, { pts, ok: false }]); onWrong(); window.setTimeout(() => setStrokes((s) => s.filter((x) => x.ok)), 500); return }
    setStrokes((s) => [...s, { pts, ok: true }])
    if (v.kind === 'ok' && v.done) onDone()
  }
  const path = (pts: Pt[]) => pts.map((p, i) => { const [x, yy] = toPx(p); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${yy.toFixed(1)}` }).join(' ')
  const outline = trace || showOutline
  const first = def.variants[0]

  return (
    <div ref={box} className="lp-board" style={{ width, height }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-board>
      <svg width={width} height={height} aria-hidden="true">
        <line x1={pad} x2={width - pad} y1={y(TOP)} y2={y(TOP)} stroke="#b9a36a" strokeWidth="2" />
        <line x1={pad} x2={width - pad} y1={y(MID)} y2={y(MID)} stroke="#b9a36a" strokeWidth="2" strokeDasharray="10 8" />
        <line x1={pad} x2={width - pad} y1={y(BASE)} y2={y(BASE)} stroke="#7a6130" strokeWidth="3" />
        <line x1={pad} x2={width - pad} y1={y(DESC)} y2={y(DESC)} stroke="#b9a36a" strokeWidth="2" strokeDasharray="10 8" />
        {outline && first.map((s, i) => <path key={i} d={path(s.pts)} fill="none" stroke="#2f8f6a" strokeWidth={Math.max(5, unit * 0.06)} strokeDasharray="2 14" strokeLinecap="round" opacity="0.9" />)}
        {outline && first[0] && (() => { const [sx, sy] = toPx(first[0].pts[0]); return <circle cx={sx} cy={sy} r={Math.max(9, unit * 0.09)} fill="#f2b632" stroke="#7a5200" strokeWidth="2" className="lp-start" /> })()}
        {strokes.map((s, i) => <path key={i} d={path(s.pts)} fill="none" stroke={s.ok ? '#1f6a4d' : '#c0463c'} strokeWidth={Math.max(8, unit * 0.1)} strokeLinecap="round" strokeLinejoin="round" opacity={s.ok ? 1 : 0.6} />)}
        {live && <path d={path(live)} fill="none" stroke="#1f6a4d" strokeWidth={Math.max(8, unit * 0.1)} strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    </div>
  )
}
