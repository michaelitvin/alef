// Letter Pop's save format: its key and defaults. No side effects (no store is created), so the home card and the parent
// area can read it without writing.
import { START_STATE, type LetterPopState } from './logic/state'

export const SAVE_KEY = 'alef-letterpop'
export const SAVE_VERSION = 1

export interface LetterPopSave extends LetterPopState {
  /** all his points: a count that only grows */
  totalPoints: number
  best: number
  runs: number
}

export const DEFAULT_SAVE: LetterPopSave = { ...START_STATE, totalPoints: 0, best: 0, runs: 0 }
