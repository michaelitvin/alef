// The cover: the sky, the cat with a few letters in orbs, all his points and his best, the play triangle, the parent button
// (the shared gate) and the house. No text but letters and digits.
import { HomeButton } from '../../shared/HomeButton'
import { ParentGate } from '../../shared/parentGate/ParentGate'
import { IMAGES } from '../assets/images'
import { Ball } from '../components/Ball'
import { Cat } from '../components/Cat'
import { useViewport } from '../layout'
import { useLetterPopStore } from '../store'
import { Cup, PlayTriangle, SlidersGlyph, Star } from './icons'

const DECOR: [string, number, number][] = [['A', 0.12, 0.3], ['b', 0.3, 0.62], ['Sh', 0.2, 0.55], ['m', 0.42, 0.28]]

export function Cover({ onPlay, loading, onParent, onHome }: { onPlay: () => void; loading: boolean; onParent: () => void; onHome: () => void }) {
  const vp = useViewport()
  const { totalPoints, best } = useLetterPopStore()
  const size = Math.round(Math.min(vp.w, vp.h) * 0.2)
  return (
    <div className="lp-cover-screen" data-screen="cover" data-layout={vp.layout}>
      <img className="lp-bg" src={IMAGES.sky} alt="" draggable={false} />
      {DECOR.map(([t, x, y]) => (
        <div key={t} className="lp-decor" style={{ left: vp.w * x, top: vp.h * y }}><Ball text={t} size={size} /></div>
      ))}
      <Cat pose="idle" height={Math.round(vp.h * (vp.layout === 'wide' ? 0.7 : 0.45))} style={{ right: vp.w * 0.05, bottom: 0 }} />
      <div className="lp-counts"><span className="lp-count"><Star size={30} /><span data-num>{totalPoints}</span></span><span className="lp-count"><Cup size={30} /><span data-num>{best}</span></span></div>
      <button type="button" className="lp-play-btn" aria-label="play" data-loading={loading || undefined} onClick={onPlay}><PlayTriangle size={Math.round(size * 1.1)} /></button>
      <HomeButton onHome={onHome} className="lp-home" />
      <ParentGate label="parent settings (hold)" className="lp-parent-btn" onOpen={onParent}><SlidersGlyph /></ParentGate>
    </div>
  )
}
