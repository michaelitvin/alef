// Letter Pop: the English letters, a separate app in the alef repo (spec: docs/superpowers/specs/2026-12-29-letter-pop-design.md).
import { useEffect, useRef, useState } from 'react'
import { unlockAudioOutput } from '../shared/gameAudio/output'
import { useGameShell } from '../shared/shell/GameShell'
import { ParentArea } from '../parent/ParentArea'
import { preloadLetterPop } from './assets/preload'
import { stopAll } from './audio/letterPopAudio'
import type { EndInfo } from './controller'
import { Cover } from './screens/Cover'
import { End } from './screens/End'
import { Play } from './screens/Play'
import { rehydrateLetterPop } from './store'
import { letterPopTelemetry } from './telemetry'

type Screen = 'cover' | 'play' | 'end' | 'parent'

/** back to alef's home screen, the hub of all the games (never the game's cover) */
function defaultGoHome() { location.assign(import.meta.env.BASE_URL) }

export default function LetterPopApp({ goHome = defaultGoHome }: { goHome?: () => void } = {}) {
  const [screen, setScreen] = useState<Screen>('cover')
  const screenRef = useRef(screen)
  screenRef.current = screen
  /** a new run mounts a new play screen */
  const [runKey, setRunKey] = useState(0)
  const [end, setEnd] = useState<EndInfo | null>(null)
  useEffect(() => rehydrateLetterPop(), [])
  const newRun = () => { setRunKey((k) => k + 1); setScreen('play') }
  // no askGender: the lines have no boy or girl form yet, so play never asks
  const shell = useGameShell({ preload: preloadLetterPop, canStart: () => screenRef.current === 'cover', onPlay: newRun })
  const leave = () => { stopAll(); letterPopTelemetry.flush(); goHome() }
  const inRun = screen === 'play' || screen === 'end'
  return (
    <div className="lp-root" data-screen={screen} data-loading={shell.loading || undefined}>
      {inRun && <Play key={runKey} goHome={goHome} onEnd={(i) => { setEnd(i); setScreen('end') }} />}
      {screen === 'end' && end && <End info={end} onAgain={() => { unlockAudioOutput(); newRun() }} onHome={leave} />}
      {screen === 'cover' && <Cover onPlay={shell.play} loading={shell.loading} onParent={() => setScreen('parent')} onHome={leave} />}
      {screen === 'parent' && (
        <ParentArea game="letterpop" onClose={() => setScreen('cover')} track={letterPopTelemetry.track} telemetry={letterPopTelemetry} homeHref={import.meta.env.BASE_URL} />
      )}
    </div>
  )
}
