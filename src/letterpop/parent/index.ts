// Letter Pop's part in the parent area (src/parent). Light on purpose: no store, audio or telemetry module here (depcruise:
// game-parent-index-is-light); its settings load with React.lazy, only on Letter Pop's page. Its log is declared here
// (`logs`, from the light telemetryLog.ts, never the instance): the registry registers it on every game page.
import { lazy } from 'react'
import { confusionList, persistedState, type GameParent } from '../../parent/types'
import { ITEMS } from '../content/items'
import { SAVE_KEY, type LetterPopSave } from '../saveFormat'
import { LETTERPOP_LOG } from '../telemetryLog'

/** items that he has answered at least three times with few mistakes (the same rule as logic/state.ts `isKnown`, read light from the raw save) */
function knownOf(s: Partial<LetterPopSave>): string[] {
  return ITEMS.filter((i) => {
    const st = s.stats?.[i.id]
    return !!st && st.seen >= 3 && st.wrong + st.timeout <= Math.floor(st.seen * 0.2)
  }).map((i) => i.id)
}

export const letterPopParent: GameParent = {
  id: 'letterpop',
  title: 'Letter Pop',
  saveKey: SAVE_KEY,
  logs: [LETTERPOP_LOG],
  Settings: lazy(() => import('./Settings')),
  summary: (raw) => {
    const s = persistedState<LetterPopSave>(raw)
    if (!s) return null
    const known = knownOf(s)
    return `Knows ${known.filter((id) => id.length === 1).length} of 26 letters · pairs ${known.filter((id) => id.length === 2 || id === 'igh').length} · runs ${s.runs ?? 0} · best ${s.best ?? 0} · points ${s.totalPoints ?? 0}`
  },
  details: (raw) => {
    const s = persistedState<LetterPopSave>(raw)
    if (!s) return []
    const known = knownOf(s)
    const asked = ITEMS.filter((i) => s.stats?.[i.id]).map((i) => i.id).filter((id) => !known.includes(id))
    return [
      ...(known.length ? [{ id: 'letterpop-known', title: 'Knows', items: [known.join(' ')] }] : []),
      ...(asked.length ? [{ id: 'letterpop-working', title: 'Working on', items: [asked.join(' ')] }] : []),
    ]
  },
  mixups: (raw) => confusionList(persistedState<LetterPopSave>(raw)?.confusions),
  reset: async () => { (await import('./reset')).default() },
}
