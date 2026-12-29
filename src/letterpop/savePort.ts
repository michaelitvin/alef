// The play controller's reads and writes of the save: the persisted store in the app, a plain in-memory one in tests
// (which writes nothing to localStorage).
import { createStore } from 'zustand/vanilla'
import { DEFAULT_SAVE, type LetterPopSave } from './saveFormat'
import { letterPopCreator, useLetterPopStore, type Actions } from './store'

export interface LetterPopSavePort {
  get(): LetterPopSave
  answer: Actions['answer']
  endRun: Actions['endRun']
}

export const storeSavePort: LetterPopSavePort = {
  get: () => useLetterPopStore.getState(),
  answer: (...a) => useLetterPopStore.getState().answer(...a),
  endRun: (...a) => useLetterPopStore.getState().endRun(...a),
}

export function memorySavePort(initial: Partial<LetterPopSave> = {}): LetterPopSavePort {
  const store = createStore(letterPopCreator)
  store.setState({ ...DEFAULT_SAVE, ...initial })
  return {
    get: () => store.getState(),
    answer: (...a) => store.getState().answer(...a),
    endRun: (...a) => store.getState().endRun(...a),
  }
}
