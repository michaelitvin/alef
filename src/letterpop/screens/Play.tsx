// The play screen: the sky, the top bar (pause, the speaker that asks again, the points), the round's field, the cat. The
// layout follows the screen's shape; when it turns, the round stays. No text but the letters and the digits.
import { HomeButton, PauseButton } from '../../shared/HomeButton'
import { IMAGES } from '../assets/images'
import { BallField } from '../components/BallField'
import { Cat } from '../components/Cat'
import { DrawBoard } from '../components/DrawBoard'
import { MatchField } from '../components/MatchField'
import { MemoryGrid } from '../components/MemoryGrid'
import { Ball } from '../components/Ball'
import type { EndInfo, PlayView } from '../controller'
import { WRITE_HINT_STROKES } from '../controller'
import { useViewport, type Layout } from '../layout'
import { usePlay } from '../usePlay'
import { PlayTriangle, Speaker, Star } from './icons'

const BAR = 64

interface Rect { x: number; y: number; w: number; h: number }
interface Places { field: Rect; board?: Rect; shown?: Rect; catH: number; catBottom: number }

/** where each part of a round goes, by the screen's shape and the round's mode */
export function placesFor(layout: Layout, w: number, h: number, mode: string): Places {
  const top = BAR
  const ah = h - top
  const writing = mode === 'trace' || mode === 'draw'
  if (layout === 'wide') {
    const catH = Math.round(Math.min(ah * 0.6, 330))
    const base = { catH, catBottom: 0 }
    if (writing) return { ...base, board: { x: 12, y: top + 8, w: Math.round(w * 0.4), h: ah - 16 }, field: { x: Math.round(w * 0.43), y: top, w: Math.round(w * 0.33), h: ah } }
    if (mode === 'otherCase') return { ...base, shown: { x: 16, y: top + 12, w: 140, h: 140 }, field: { x: 170, y: top, w: Math.round(w * 0.78) - 170, h: ah } }
    return { ...base, field: { x: 0, y: top, w: Math.round(w * 0.78), h: ah } }
  }
  const catH = Math.round(Math.min(ah * 0.22, 190))
  if (writing) {
    const boardH = Math.round(ah * 0.52)
    return { catH, catBottom: boardH + 4, board: { x: 10, y: h - boardH - 10, w: w - 20, h: boardH }, field: { x: 0, y: top, w, h: ah - boardH - 14 } }
  }
  if (mode === 'otherCase') return { catH, catBottom: 4, shown: { x: 16, y: top + 6, w: 110, h: 110 }, field: { x: 0, y: top + 126, w, h: ah - 126 } }
  return { catH, catBottom: 4, field: { x: 0, y: top, w, h: ah } }
}

export function Play({ goHome, onEnd }: { goHome: () => void; onEnd: (i: EndInfo) => void }) {
  const { ctl, view, pause, resume, leave } = usePlay({ onEnd, goHome })
  const vp = useViewport()
  const r = view.round
  const P = r ? placesFor(vp.layout, vp.w, vp.h, r.mode) : null
  return (
    <div className="lp-play" data-round={view.roundNo} data-mode={r?.mode} data-layout={vp.layout} data-phase={view.phase}>
      <img className="lp-bg" src={IMAGES.sky} alt="" draggable={false} />
      {r && P && <PlayBody view={view} P={P} vp={vp} ctl={ctl!} />}
      <div className="lp-bar">
        <PauseButton onPause={pause} className="lp-pause" />
        <button type="button" className="lp-pill" aria-label="hear again" onPointerDown={() => ctl?.replay()}><Speaker /></button>
        <div className="lp-points" data-points><Star size={26} /><span data-num>{view.points}</span></div>
      </div>
      {view.paused && (
        <div className="lp-cover" data-cover="pause">
          <HomeButton onHome={leave} className="lp-home" />
          <button type="button" className="lp-bigplay" aria-label="play" onClick={resume}><PlayTriangle size={120} /></button>
        </div>
      )}
    </div>
  )
}

function PlayBody({ view, P, vp, ctl }: { view: PlayView; P: Places; vp: { w: number; h: number }; ctl: NonNullable<ReturnType<typeof usePlay>['ctl']> }) {
  const r = view.round!
  const place = (rc: Rect): React.CSSProperties => ({ left: rc.x, top: rc.y, width: rc.w, height: rc.h })
  const writing = r.mode === 'trace' || r.mode === 'draw'
  return (
    <>
      <Cat pose={view.mood} height={P.catH} className="lp-cat-pos" style={{ right: 8, bottom: P.catBottom }} />
      {P.shown && r.mode === 'otherCase' && r.shown && (
        <div className="lp-shown" style={place(P.shown)} data-shown><Ball text={r.shown.text} size={Math.min(P.shown.w, P.shown.h)} /></div>
      )}
      {(r.mode === 'popName' || r.mode === 'popSound' || r.mode === 'otherCase' || writing) && (
        <div className="lp-area" style={place(P.field)}>
          <BallField balls={r.balls} fieldNo={view.fieldNo} speed={view.speed} paused={view.paused} popped={view.popped} burst={view.burst} hint={view.hint}
            width={P.field.w} height={P.field.h} onPop={(k) => { if (!writing) ctl.pop(k) }} />
        </div>
      )}
      {writing && P.board && r.writeCase && (
        <div className="lp-boardwrap" style={place(P.board)}>
          <DrawBoard letter={r.balls.find((b) => b.right)!.text} trace={r.mode === 'trace'} showOutline={view.wrongStrokes >= WRITE_HINT_STROKES || view.hint}
            width={P.board.w} height={P.board.h} roundNo={view.roundNo} onWrong={() => ctl.strokeWrong()} onDone={() => ctl.drawn()} />
        </div>
      )}
      {r.mode === 'matchPairs' && (
        <div className="lp-area" style={place(P.field)}>
          <MatchField balls={r.balls} matched={view.matched} hint={view.hint} roundNo={view.roundNo} width={P.field.w} height={P.field.h} onMerge={(a, b) => ctl.merge(a, b)} />
        </div>
      )}
      {r.mode === 'memory' && (
        <div className="lp-area" style={place(P.field)}>
          <MemoryGrid cards={view.cards} hint={view.hint} width={P.field.w} height={P.field.h} onFlip={(k) => ctl.flip(k)} />
        </div>
      )}
    </>
  )
  void vp
}
