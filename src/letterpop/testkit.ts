// Test helpers: a seeded random source and states that are built from a list of known items.
import { afterAnswer, START_STATE, type LetterPopState } from './logic/state'

export function seeded(seed = 1): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** a state in which each of `ids` was answered right `times` times (so they are known), without a placement bonus */
export function knowing(ids: string[], times = 4, from: LetterPopState = START_STATE): LetterPopState {
  const rng = seeded(7)
  let s = from
  for (let i = 0; i < times; i++) for (const id of ids) s = afterAnswer(s, id, 'o', rng)
  // the helper only marks items known: the streak that it makes must not open groups on its own
  return { ...s, streak: from.streak, bonusGroups: from.bonusGroups }
}
