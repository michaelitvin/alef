// Letter Pop's own save (localStorage 'alef-letterpop'); reset never touches alef's progress.
import { create, type StateCreator } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Rng } from '../shared/adaptive'
import type { Mark } from '../shared/spacing'
import { rehydrateOnRestore } from '../shared/rehydrateOnRestore'
import { persistSaveStorage } from '../shared/saveStorage'
import { afterAnswer } from './logic/state'
import type { Mode } from './logic/types'
import { DEFAULT_SAVE, SAVE_KEY, SAVE_VERSION, type LetterPopSave } from './saveFormat'

export interface Actions {
  /** one finished round on an item: a mark, or none for a demo round (it teaches nothing) */
  answer: (id: string, mark: Mark | undefined, opts?: { tapped?: string; mode?: Mode; rng?: Rng }) => void
  endRun: (points: number) => { newBest: boolean }
  reset: () => void
}

export type LetterPopStore = LetterPopSave & Actions

export const letterPopCreator: StateCreator<LetterPopStore> = (set, get) => ({
  ...DEFAULT_SAVE,
  answer: (id, mark, o) => set((s) => afterAnswer(s, id, mark, o?.rng ?? Math.random, o?.tapped, o?.mode)),
  endRun: (points) => {
    const s = get()
    const newBest = points > s.best
    set({ runs: s.runs + 1, totalPoints: s.totalPoints + points, best: Math.max(s.best, points) })
    return { newBest }
  },
  reset: () => set({ ...DEFAULT_SAVE }),
})

export const useLetterPopStore = create<LetterPopStore>()(
  persist(letterPopCreator, {
    name: SAVE_KEY,
    version: SAVE_VERSION,
    storage: persistSaveStorage(),
    // When LetterPopSave changes, raise `version` and convert older saves here (never drop his progress: rule).
    // Fields added later take their defaults from the initial state (persist merges).
  }),
)

/** the page's restore from the browser's back/forward cache reads the save again; call once at the root */
export const rehydrateLetterPop = () => rehydrateOnRestore(useLetterPopStore)
