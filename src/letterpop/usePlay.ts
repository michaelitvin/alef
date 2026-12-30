// The play controller as a React hook: one controller per mount, the view through useSyncExternalStore; the tablet lock or
// another app pauses it, a page that goes away abandons the run (rule).
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { realSleeper, type Sleeper } from '../shared/sleeper'
import { playSfx, quiet, say, sayAfterSfx, stopAll } from './audio/letterPopAudio'
import { PlayController, type EndInfo, type PlayAudio, type PlayView } from './controller'
import { storeSavePort, type LetterPopSavePort } from './savePort'
import { letterPopTelemetry } from './telemetry'

export interface UsePlayOpts {
  onEnd: (info: EndInfo) => void
  /** after the house: to alef's home screen */
  goHome: () => void
  /** test seams */
  save?: LetterPopSavePort
  sleeper?: Sleeper
  audio?: PlayAudio
}

const noSub = () => () => {}
const WAITING: PlayView = { phase: 'between', paused: false, roundNo: 0, rounds: 0, points: 0, mood: 'idle', popped: [], burst: [], fieldNo: 0, matched: [], cards: [], hint: false, wrongStrokes: 0, speed: 0.06 }

export function usePlay(o: UsePlayOpts) {
  const opts = useRef(o)
  opts.current = o
  const [ctl, setCtl] = useState<PlayController | null>(null)
  useEffect(() => {
    const c = new PlayController({
      save: opts.current.save ?? storeSavePort,
      audio: opts.current.audio ?? { say, playSfx, sayAfterSfx, stopAll, quiet },
      track: letterPopTelemetry.track,
      setRun: letterPopTelemetry.setRun,
      flush: letterPopTelemetry.flush,
      sleeper: opts.current.sleeper ?? realSleeper,
      rng: Math.random,
      onEnd: (i) => opts.current.onEnd(i),
    })
    setCtl(c)
    const vis = () => { if (document.visibilityState === 'hidden') c.pause() }
    const hide = () => c.pageHide()
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('pagehide', hide)
    c.start()
    return () => {
      document.removeEventListener('visibilitychange', vis)
      window.removeEventListener('pagehide', hide)
      c.destroy()
    }
  }, [])
  const view = useSyncExternalStore(ctl?.subscribe ?? noSub, ctl?.getView ?? (() => WAITING))
  return {
    ctl,
    view,
    pause: () => ctl?.pause(),
    resume: () => ctl?.resume(),
    /** the house on the pause cover: the run stops and writes the log, then alef's home screen */
    leave: () => { ctl?.leave(); stopAll(); opts.current.goHome() },
  }
}
