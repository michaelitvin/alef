// 3 · Spell ladder: the ladder is built from his right answers. The wizard stands on the newest rung, in the middle of the
// ladder; the next rung is made in a slot beside the ladder, at the next rung's height (English: the word below's boxes;
// Hebrew, and the English foot: an empty dashed rung). Three plates float on the right; the one he picks flies into the
// slot, then the made rung slides into the ladder under his feet and he climbs onto it. He drags a plate onto the slot, or
// taps it.
// On a phone on its side the ladder rises into the top bar's empty middle (layout.ts intoBandView), so all of it is larger;
// the plates stay below the bar.
// The English ladder (word chains): the rung he makes shows the word below in boxes; at the early stages the place that
// changes is marked (a gold box, or an empty gold box where a letter comes in: lip → slip), later he finds it.
import { useState, type CSSProperties } from 'react'
import { useImages, useWizardArt } from '../../course/CourseContext'
import type { Choice } from '../../logic/rounds'
import { belowBand, intoBandView, STAGE_CONTENT_TOP, viewBoxOf, type FullView } from '../../layout'
import { DragPick } from '../DragPick'
import { Glyph, latinFitPx as fitPx } from '../Glyph'
import { HIT, Plate, PLATE_ASPECT, type PickState } from '../Orb'
import { Stage, toStage, type Dir, type Phase } from './Stage'

export const RUNG_W = 300
/**
 * A built rung's plate in the ladder: smaller than a plate he picks, so the rungs (RUNG_STEP apart) never overlap (a stack
 * looks like a mistake) and the ladder shows between them. Its word is as large as fits.
 */
export const RUNG_PLATE_W = 230
const RUNG_PLATE_H = RUNG_PLATE_W * PLATE_ASPECT
const LADDER_GLYPH_PX = 96
/** the rungs' step: the top English rung's row (6 rungs) stays below the top bar on a phone, and the wizard on it on the screen */
const RUNG_STEP = 124
const RUNG_Y = (k: number) => 805 - k * RUNG_STEP
const PLATE_X = 1403
export const PLATE_W = 300
/** the plates' centres, one above the other */
const PLATE_STEP = 170
/** a plate's hit area's half height (its box on the screen) */
const PLATE_HALF = (PLATE_W * PLATE_ASPECT * HIT) / 2
/** the wizard's height, and where his feet are before the first rung (the stage ends at 900) */
const LADDER_WIZ_H = 250
const WIZ_START_FEET = 893
/** his boots on a rung: on its top edge, clear of its word (the art's feet are at 0.988 of its height) */
const WIZ_FEET_ON_RUNG = -RUNG_PLATE_H / 2 + 16
const WIZ_FEET_AT = 0.988
export const LADDER_CX = 505
export const LADDER_PLATE_X = PLATE_X
/** the room between the ladder's rungs and the slot beside it */
const ROW_AIR = 18
/** the slot's left edge: the rung he makes is beside the ladder, on the plates' side */
export const SLOT_L = LADDER_CX + RUNG_W / 2 + ROW_AIR
/** the empty rung's middle in the slot (Hebrew, and the English foot) */
export const SLOT_CX = SLOT_L + RUNG_W / 2
/**
 * A box of the rung he makes (English), in stage units: at least this wide for a word of up to 4 boxes (about 44 CSS px on
 * a 740×360 phone; the rule asks for about 56 px: a recorded exception, the tap strip is the whole row and a tap goes to
 * the nearest box). Longer rows get narrower boxes.
 */
export const LADDER_BOX_W = 125
const BOX_GAP = 8
/** The boxes' row: in the slot beside the ladder, from its left edge, at most 4 boxes of LADDER_BOX_W wide. */
export const BOX_ROW_W = 4 * LADDER_BOX_W + 3 * BOX_GAP
const BOX_MAX_W = LADDER_BOX_W
const BOX_H = LADDER_BOX_W
/** the box's letter size: as large as before in a box this high */
const BOX_GLYPH_PX = 100
/** the box row's centres in the slot, left to right (the stage is ltr on English Spell Quest) */
export function rungBoxXs(n: number): { xs: number[]; w: number } {
  const w = Math.min(BOX_MAX_W, (BOX_ROW_W - BOX_GAP * (n - 1)) / n)
  const left = SLOT_L + w / 2
  return { xs: Array.from({ length: n }, (_, i) => left + i * (w + BOX_GAP)), w }
}

/** the middle of the slot's content: an English row of n boxes, or (n 0) the empty rung */
export function slotCx(n: number): number {
  if (!n) return SLOT_CX
  const { xs } = rungBoxXs(n)
  return (xs[0] + xs[xs.length - 1]) / 2
}

/** the rung he makes (English): the word below's boxes; `marked`: box `at` is gold, or with `grow` 1 an empty gold box comes in there */
interface RungChange { from: Choice[]; at: number; grow?: 1 | -1; marked: boolean }

/** the boxes of the rung he makes: each its text (null: the empty box that comes in) and whether it is marked */
function rungBoxes(c: RungChange): { text: string | null; mark: boolean }[] {
  const boxes = c.from.map((x, i) => ({ text: x.text as string | null, mark: c.marked && c.grow !== 1 && i === c.at }))
  if (c.marked && c.grow === 1) boxes.splice(c.at, 0, { text: null, mark: true })
  return boxes
}

/**
 * Where a drop at stage x puts the part on an unmarked rung (he finds the place): the box under it when a box changes,
 * the gap between boxes (0: before the first) when one comes in
 */
function dropPlace(c: RungChange, x: number): number {
  const { xs } = rungBoxXs(c.from.length)
  if (c.grow === 1) return xs.filter((bx) => bx < x).length
  let best = 0
  xs.forEach((bx, i) => { if (Math.abs(bx - x) < Math.abs(xs[best] - x)) best = i })
  return best
}

/** the demo hand's fingertip on its plate, from the plate's middle: the plate's top left, clear of its letter */
export const HAND_DX = -130
export const HAND_DY = -(PLATE_W * PLATE_ASPECT) / 2 + 8

/**
 * The stage y of the middle of a plate that hovers over the box row: a lifted plate (a tap), and the demo's plate. It is
 * above the row, clear of it, and below the top bar's band.
 */
export function hoverY(view: FullView | null, built: number, rungs: number): number {
  return hoverPlate(view, built, rungs).y
}

/**
 * The hovering plate (its middle `x`, `y`, and its scale). It sits above the box row, over the slot. Where the room above
 * the row is short (the top rungs: the stage's top, or the top bar's band) it shrinks, down to 0.6; where even that does
 * not fit, it hangs below the row (the slot has nothing under it: the made rungs are in the ladder). It never covers the
 * row, the ladder or the plates.
 */
export function hoverPlate(view: FullView | null, built: number, rungs: number): { x: number; y: number; s: number } {
  const half = (PLATE_W * PLATE_ASPECT) / 2
  const row = nextRungY(built, rungs)
  const x = SLOT_L + BOX_ROW_W / 2
  const bottom = row - BOX_H / 2 - 12
  const room = bottom - plateTop(view)
  if (room >= 0.6 * 2 * half) { const s = Math.min(1, room / (2 * half)); return { x, y: bottom - s * half, s } }
  return { x, y: row + BOX_H / 2 + 12 + half, s: 1 }
}

/** where the part goes on the rung he makes (the demo's hand): its box, or the gap where a box comes in */
export function rungPlaceX(c: RungChange): number {
  if (c.marked) { const { xs } = rungBoxXs(rungBoxes(c).length); return xs[c.at] }
  const { xs, w } = rungBoxXs(c.from.length)
  if (c.grow !== 1) return xs[c.at]
  return c.at === 0 ? xs[0] - w / 2 : c.at >= xs.length ? xs[xs.length - 1] + w / 2 : (xs[c.at - 1] + xs[c.at]) / 2
}

/**
 * Where the demo's plate goes (its middle x): over its place on the row, but never left of the slot (it would cover the
 * ladder and the wizard); the empty rung's middle where no row is made
 */
export const demoPlateX = (c?: RungChange) => (c ? Math.max(rungPlaceX(c), SLOT_L + PLATE_W / 2) : SLOT_CX)

/**
 * What glows on the rung he makes: `cue` the voice names the place now (pulses), `soft` he can answer (a soft pulse), `drag`
 * a plate is held (the row glows), `over` it is over the row (more)
 */
export type RungGlow = 'cue' | 'soft' | 'drag' | 'over'
const GLOW_FILL: Record<RungGlow | 'lift', number> = { cue: 0.3, soft: 0.1, drag: 0.2, over: 0.45, lift: 0.22 }

/**
 * The swap's boxes (the step `swap`): the new letter is in its place (a box more where it comes in), and the letter that
 * goes out (`out`, its box's index) drops out of the row
 */
function swappedBoxes(c: RungChange, text: string): { boxes: { text: string | null; mark: boolean }[]; out?: { text: string; i: number } } {
  const boxes = c.from.map((x) => ({ text: x.text as string | null, mark: false }))
  if (c.grow === 1) { boxes.splice(c.at, 0, { text, mark: true }); return { boxes } }
  const out = { text: c.from[c.at].text, i: c.at }
  boxes[c.at] = { text, mark: true }
  return { boxes, out }
}

function MakingRung(p: {
  change: RungChange; y: number; /** a plate is lifted: the boxes glow and a tap on the row places it */ lifted?: boolean; glow?: RungGlow; onPlace?: (place: number) => void
  /** the swap: the new letter (the placed plate's text) is in the row, the old one drops out */
  swapped?: string
}) {
  const sw = p.swapped !== undefined ? swappedBoxes(p.change, p.swapped) : undefined
  const boxes = sw ? sw.boxes : rungBoxes(p.change)
  const { xs, w } = rungBoxXs(boxes.length)
  const left = xs[0] - w / 2 - BOX_GAP
  const width = xs[xs.length - 1] + w / 2 + BOX_GAP - left
  // a tap on the gap at either end of a row where a box comes in (grow): the tap row reaches further out (a tap only; the
  // left stays clear of the wizard's staff, ROW_AIR)
  const tapL = p.change.grow === 1 ? ROW_AIR / 2 : 0
  const tapR = p.change.grow === 1 ? w / 2 + BOX_GAP : 0
  const gold = boxes.findIndex((b) => b.mark)
  // a marked rung (stages 1-3) glows its gold box while he is asked or can answer; the row glows while he holds a plate
  // (more over it); an unmarked rung has no gold box: its row glows instead
  const held = p.glow === 'drag' || p.glow === 'over'
  const boxGlow = gold >= 0 && (p.glow === 'cue' || p.glow === 'soft') ? p.glow : undefined
  const rowGlow = held ? p.glow : p.lifted ? 'lift' : gold < 0 && (p.glow === 'cue' || p.glow === 'soft') ? p.glow : undefined
  return (
    // it rises from the rung below as it comes (the row is a copy of the word below, made to change)
    <g data-making-rung data-marked={p.change.marked ? '1' : '0'} className="d2-row-rise" {...(p.lifted ? { 'data-lifted': '' } : {})} {...(sw ? { 'data-swapped': '' } : {})}>
      {rowGlow && <rect data-row-glow={rowGlow} {...(p.lifted ? { 'data-place-glow': '' } : {})} className={rowGlow === 'cue' || rowGlow === 'soft' ? `d2-cue d2-cue-${rowGlow}` : undefined} x={left - 2} y={p.y - BOX_H / 2 - 10} width={width + 4} height={BOX_H + 20} rx={22} fill="#ffd34d" fillOpacity={GLOW_FILL[rowGlow]} stroke="#ffd34d" strokeOpacity={rowGlow === 'over' ? 1 : 0.8} strokeWidth={rowGlow === 'over' ? 10 : 6} pointerEvents="none" />}
      {boxGlow && <rect data-box-glow={boxGlow} className={`d2-cue d2-cue-${boxGlow}`} x={xs[gold] - w / 2 - 12} y={p.y - BOX_H / 2 - 12} width={w + 24} height={BOX_H + 24} rx={24} fill="#ffd34d" fillOpacity={GLOW_FILL[boxGlow]} stroke="#ffd34d" strokeOpacity={0.9} strokeWidth={6} pointerEvents="none" />}
      {boxes.map((b, i) => (
        <g key={i} data-box={b.text ?? '_'} {...(b.mark ? { 'data-marked-box': '' } : {})}>
          <rect x={xs[i] - w / 2} y={p.y - BOX_H / 2} width={w} height={BOX_H} rx={14} fill="#1b0f3c" fillOpacity={0.55}
            stroke={b.mark ? '#ffd34d' : '#fff6d8'} strokeWidth={b.mark ? 7 : 5} strokeDasharray={b.text === null ? '14 10' : undefined} />
          {/* the marked letter is the one that goes: faded (after the swap, the marked box holds the new letter) */}
          {b.text !== null && <g opacity={b.mark && !sw ? 0.45 : 1}><Glyph text={b.text} px={fitPx(b.text, w, BOX_GLYPH_PX)} x={xs[i]} y={p.y} alphabet="latin" /></g>}
        </g>
      ))}
      {sw?.out && (
        <g data-out={sw.out.text} className="d2-letter-out" opacity={0.45}>
          <Glyph text={sw.out.text} px={fitPx(sw.out.text, w, BOX_GLYPH_PX)} x={xs[sw.out.i]} y={p.y} alphabet="latin" />
        </g>
      )}
      {/* a lifted plate: a tap on the row (a box, or the gap where one comes in) places it there, as a drop does */}
      {p.lifted && (
        <rect data-place-row x={left - tapL} y={p.y - BOX_H / 2} width={width + tapL + tapR} height={BOX_H} fill="transparent" style={{ cursor: 'pointer' }}
          onPointerUp={(e) => p.onPlace?.(dropPlace(p.change, toStage(e.currentTarget, e.clientX, e.clientY).x))} />
      )}
    </g>
  )
}

/** a box in stage units */
export interface Box { x: number; y: number; w: number; h: number }

/**
 * The three plates float by the next empty rung: centred on it, shifted (not squashed) to stay on the stage, and with
 * `minTop` (stage y) their boxes start below it (the top bar's band in a full view: at the top rungs they move down).
 */
export function plateYs(built: number, rungs: number, minTop = 0): number[] {
  const lo = Math.max(160 + PLATE_STEP, minTop + PLATE_STEP + PLATE_HALF)
  const c = Math.min(800 - PLATE_STEP, Math.max(lo, RUNG_Y(Math.min(built, rungs - 1))))
  return [c - PLATE_STEP, c, c + PLATE_STEP]
}

/** the next empty rung's y (the drop target) */
export const nextRungY = (built: number, rungs: number) => RUNG_Y(Math.min(built, rungs - 1))

/** The ladder's view on a w×h screen: into the band where it fits (layout.ts intoBandView), else none (the stage as before). */
export function ladderView(size?: { w: number; h: number }): FullView | null {
  if (!size) return null
  return intoBandView(size.w, size.h, LADDER_CX, RUNG_W, STAGE_CONTENT_TOP.ladder)
}

/** where the plates' boxes may start in a view (stage y): below the band */
export const plateTop = (view: FullView | null) => (view ? belowBand(view) : 0)

/**
 * The screen's boxes (stage units): the ladder, its built rungs, the plates (their hit areas), the wizard (on the newest
 * rung, in the middle of the ladder) and the slot beside the ladder where the next rung is made (with its glow; English
 * `row`: the widest box row; else the empty rung; null when the ladder is built).
 */
export function ladderBoxes(built: number, rungs: number, view: FullView | null = null, /** English: the rung he makes has a box row */ row = false) {
  const lh = RUNG_Y(0) - RUNG_Y(rungs - 1) + 170
  const lw = lh * (216 / 600)
  const ph = PLATE_W * PLATE_ASPECT
  const feet = built ? RUNG_Y(Math.min(built, rungs) - 1) + WIZ_FEET_ON_RUNG : WIZ_START_FEET
  const ys = plateYs(built, rungs, plateTop(view))
  const next = nextRungY(built, rungs)
  // (English: the row and its glow, 10 above and below; the empty rung: a plate's size)
  const slot: Box | null = built >= rungs ? null : row && built
    ? { x: SLOT_L - BOX_GAP - 2, y: next - BOX_H / 2 - 12, w: BOX_ROW_W + 2 * BOX_GAP + 4, h: BOX_H + 24 }
    : { x: SLOT_L, y: next - ph / 2, w: RUNG_W, h: ph }
  return {
    ladder: { x: LADDER_CX - lw / 2, y: RUNG_Y(rungs - 1) - 110, w: lw, h: lh } as Box,
    rungs: Array.from({ length: Math.min(built, rungs) }, (_, k): Box => ({ x: LADDER_CX - RUNG_PLATE_W / 2, y: RUNG_Y(k) - RUNG_PLATE_H / 2, w: RUNG_PLATE_W, h: RUNG_PLATE_H })),
    plates: built < rungs ? ys.map((y): Box => ({ x: PLATE_X - (PLATE_W * HIT) / 2, y: y - (ph * HIT) / 2, w: PLATE_W * HIT, h: ph * HIT })) : [],
    plateYs: ys,
    wizard: { x: LADDER_CX - LADDER_WIZ_H * 0.4, y: feet - WIZ_FEET_AT * LADDER_WIZ_H, w: LADDER_WIZ_H * 0.8, h: LADDER_WIZ_H } as Box,
    slot,
  }
}

export function Ladder(p: {
  built: Choice[]; plates: Choice[]; rungs: number
  /** `box`: on an unmarked English rung, the place he dropped the plate on (dropPlace; unset: a tap) */
  onPick: (id: string, box?: number) => void; phase: Phase; reveal?: { right: string; wrong?: string }; correctId?: string
  /** the demo drags this plate to the next rung as the hand moves (t from 0 to 1) */
  demo?: { id: string; t: number }
  /** the screen's size: on a phone on its side the ladder rises into the band (ladderView) */
  size?: { w: number; h: number }
  /** the course's direction (default: Hebrew's) */
  dir?: Dir
  /** English: the rung he makes, from the word below (none on the first rung and in Hebrew) */
  change?: RungChange
  /** an unmarked rung: the plate a tap lifted above the box row (the boxes glow) */
  lifted?: string
  /** English: what the voice names now: the foot rung, or the place the new letter goes (glows) */
  cue?: 'foot' | 'box'
  /**
   * The swap after the right move (the controller steps it): `fly` the plate flies to its place (English: its box or the
   * gap; Hebrew: onto the rung); `swap` English: the new letter is in the row and the old one drops out (Hebrew: the plate
   * stays on the rung). Then the rung is built.
   */
  placing?: { id: string; step: 'fly' | 'swap' }
}) {
  // a plate is held: where the finger is (the box row glows, more when it is over it)
  const [held, setHeld] = useState<{ x: number; y: number } | null>(null)
  const images = useImages()
  const alphabet = p.dir === 'ltr' ? 'latin' : 'hebrew'
  // a Latin word fits its plate (Hebrew's letters keep their size)
  const px = (text: string, w: number) => (alphabet === 'latin' ? fitPx(text, w, LADDER_GLYPH_PX) : Math.round((LADDER_GLYPH_PX * w) / PLATE_W))
  const wiz = useWizardArt()
  const view = ladderView(p.size)
  const b = ladderBoxes(p.built.length, p.rungs, view, alphabet === 'latin')
  const fixY = b.plateYs
  const can = p.phase === 'answer'
  const change = p.change && p.plates.length > 0 && p.built.length < p.rungs ? p.change : undefined
  const rungY0 = nextRungY(p.built.length, p.rungs)
  // the slot beside the ladder: the row's box count (0: the empty rung), its middle and its right edge
  const slotN = change ? (change.marked ? rungBoxes(change).length : change.from.length) : 0
  const slotMid = slotCx(slotN)
  const slotR = slotN ? SLOT_L + 2 * (slotMid - SLOT_L) : SLOT_L + RUNG_W
  const over = held && Math.abs(held.y - rungY0) < BOX_H && held.x > SLOT_L - 100 && held.x < slotR + 20
  // the rung he just made slides from the slot into the ladder (it mounts at its place in the ladder); he climbs after it
  const n = p.built.length
  const [seen, setSeen] = useState(n)
  const [fresh, setFresh] = useState(-1)
  const [lastSlot, setLastSlot] = useState(slotMid)
  if (p.plates.length > 0 && slotMid !== lastSlot) setLastSlot(slotMid)
  if (n !== seen) { setSeen(n); setFresh(n === seen + 1 ? seen : -1) }
  const slotEmpty = !change && p.plates.length > 0 && n < p.rungs
  const glow: RungGlow | undefined = held ? (over ? 'over' : 'drag') : p.cue === 'box' ? 'cue' : can && !p.lifted ? 'soft' : undefined
  return (
    <Stage bg="bg-ground" dir={p.dir} {...(view ? { viewBox: viewBoxOf(view), 'data-into-band': '' } : {})}>
      {images['s-ladder']
        ? <image href={images['s-ladder']} x={b.ladder.x} y={b.ladder.y} width={b.ladder.w} height={b.ladder.h} preserveAspectRatio="none" />
        : <g stroke="#e7b860" strokeWidth={14}><line x1={690} y1={80} x2={690} y2={880} /><line x1={910} y1={80} x2={910} y2={880} /></g>}
      {slotEmpty && (
        // the empty rung beside the ladder, where the next rung is made: it glows while he holds a plate
        <rect data-slot className="d2-row-rise" x={SLOT_L} y={rungY0 - (RUNG_W * PLATE_ASPECT) / 2 + 8} width={RUNG_W} height={RUNG_W * PLATE_ASPECT - 16} rx={26}
          fill={held ? '#ffd34d' : '#1b0f3c'} fillOpacity={held ? (over ? 0.45 : 0.2) : 0.35} stroke={held ? '#ffd34d' : '#fff6d8'} strokeOpacity={held && over ? 1 : 0.8}
          strokeWidth={held && over ? 10 : 6} strokeDasharray="22 14" pointerEvents="none" {...(held ? { 'data-row-glow': over ? 'over' : 'drag' } : {})} />
      )}
      {p.built.map((c, k) => (
        <g key={k} data-rung={k} {...(k === fresh ? { className: 'd2-rung-in', style: { '--d2-slide': `${lastSlot - LADDER_CX}px` } as CSSProperties } : {})}>
          {p.cue === 'foot' && change && k === p.built.length - 1 && (
            <rect data-cue-glow="foot" className="d2-cue d2-cue-cue" x={LADDER_CX - RUNG_PLATE_W / 2 - 12} y={RUNG_Y(k) - RUNG_PLATE_H / 2 - 4} width={RUNG_PLATE_W + 24} height={RUNG_PLATE_H + 8} rx={26}
              fill="#ffd34d" fillOpacity={0.3} stroke="#ffd34d" strokeOpacity={0.9} strokeWidth={6} pointerEvents="none" />
          )}
          <Plate w={RUNG_PLATE_W} x={LADDER_CX} y={RUNG_Y(k)} state="idle" still><Glyph text={c.text} px={px(c.text, RUNG_PLATE_W)} x={LADDER_CX} y={RUNG_Y(k)} alphabet={alphabet} /></Plate>
        </g>
      ))}
      {change && <MakingRung key={p.built.length} change={change} swapped={p.placing?.step === 'swap' ? p.plates.find((c) => c.id === p.placing!.id)?.text : undefined} y={nextRungY(p.built.length, p.rungs)} lifted={!change.marked && p.lifted !== undefined && can} glow={glow} onPlace={(place) => p.lifted && p.onPick(p.lifted, place)} />}
      {wiz('s-wizard-idle') && (
        // a new ladder: he is back at the start at once (sliding down from the top he would pass under the bar's buttons)
        <image data-wizard href={wiz('s-wizard-idle')} x={b.wizard.x} y={b.wizard.y} width={b.wizard.w} height={b.wizard.h} className={fresh >= 0 ? 'd2-climb d2-climb-late' : 'd2-climb'}
          style={p.built.length === 0 ? { transition: 'none' } : undefined} />
      )}
      {p.plates.map((c, i) => {
        let state: PickState = p.phase === 'feedback' || p.phase === 'celebrate' ? 'off' : 'idle'
        if (p.reveal?.right === c.id) state = 'reveal'
        else if (p.reveal?.wrong === c.id) state = 'wrong'
        // the plate he placed stays lit while it flies to its place
        if (p.placing?.id === c.id) state = 'idle'
        const rungY = nextRungY(p.built.length, p.rungs)
        const lifted = !!change && !change.marked && p.lifted === c.id && can
        const hover = hoverPlate(view, p.built.length, p.rungs)
        const liftY = hover.y
        // the swap: the plate flies to its place (English: shrunk to its box), and in the step `swap` it is the row's (English)
        const placing = p.placing?.id === c.id
        let fly: string | undefined
        if (placing) {
          const box = change ? rungBoxXs(change.marked ? rungBoxes(change).length : change.from.length).w : PLATE_W
          const s = change ? box / PLATE_W : 1
          const tx = change ? rungPlaceX(change) : SLOT_CX
          fly = `translate(${tx - s * PLATE_X}px, ${rungY - s * fixY[i]}px) scale(${s})`
        }
        return (
          <DragPick key={c.id} attrs={{ 'data-plate': c.id }} enabled={can || (p.phase === 'mistake' && state === 'reveal')}
            onDrag={(q) => setHeld(q)}
            onPick={(q) => (change && !change.marked && q ? p.onPick(c.id, dropPlace(change, q.x)) : p.onPick(c.id))}
            // anywhere over the slot counts, and a little round it (a child's drop is not precise)
            inZone={(q) => q.x > SLOT_L - 100 && q.x < slotR + 30 && Math.abs(q.y - rungY) < 140}
            demo={p.demo?.id === c.id ? { t: p.demo.t, dx: demoPlateX(change) - PLATE_X, dy: (change ? liftY : rungY) - fixY[i], ...(change ? { s: hover.s, at: { x: PLATE_X, y: fixY[i] } } : {}) } : undefined}>
            {/* a tapped plate (unmarked rung) is lifted above the box row; a tap on it puts it back */}
            <g data-lifted={lifted ? '' : undefined} {...(placing ? { 'data-placing': p.placing!.step, className: 'd2-plate-fly' } : {})}
              style={fly ? { transform: fly, opacity: change && p.placing!.step === 'swap' ? 0 : 1 } : undefined}
              transform={lifted ? `translate(${hover.x - PLATE_X} ${hover.y - fixY[i]}) translate(${PLATE_X} ${fixY[i]}) scale(${hover.s}) translate(${-PLATE_X} ${-fixY[i]})` : undefined}>
              <Plate w={PLATE_W} x={PLATE_X} y={fixY[i]} state={state} testCorrect={c.id === p.correctId}>
                <Glyph text={c.text} px={px(c.text, PLATE_W)} x={PLATE_X} y={fixY[i]} alphabet={alphabet} />
              </Plate>
            </g>
          </DragPick>
        )
      })}
    </Stage>
  )
}
