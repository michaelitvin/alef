// The end of a run: the happy cat, the points of the run (digits) and the cup when it is his best, the play triangle to go
// again, and the house in the same corner as on the other screens.
import { HomeButton } from '../../shared/HomeButton'
import { IMAGES } from '../assets/images'
import { Cat } from '../components/Cat'
import type { EndInfo } from '../controller'
import { useViewport } from '../layout'
import { Cup, PlayTriangle, Star } from './icons'

export function End({ info, onAgain, onHome }: { info: EndInfo; onAgain: () => void; onHome: () => void }) {
  const vp = useViewport()
  return (
    <div className="lp-cover-screen lp-end" data-screen="end" data-layout={vp.layout}>
      <img className="lp-bg" src={IMAGES.sky} alt="" draggable={false} />
      <Cat pose="happy" height={Math.round(vp.h * (vp.layout === 'wide' ? 0.72 : 0.42))} style={{ right: vp.w * 0.08, bottom: 0 }} />
      <div className="lp-result"><span className="lp-count lp-big"><Star size={44} /><span data-num>{info.points}</span></span>{info.newBest && <span className="lp-count lp-big" data-newbest><Cup size={44} /></span>}</div>
      <button type="button" className="lp-play-btn" aria-label="play again" onClick={onAgain}><PlayTriangle size={110} /></button>
      <HomeButton onHome={onHome} className="lp-home" />
    </div>
  )
}
