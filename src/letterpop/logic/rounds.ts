// A round, as data: what the voice asks, which balls or cards show, which are right. The canvas draws it; nothing here
// knows about pixels or time.
import type { Rng } from '../../shared/adaptive'
import { itemOf } from '../content/items'
import { distractors } from './pick'
import { activeIds, isKnown, upperOpen, type LetterPopState } from './state'
import type { Case, Mode } from './types'

export interface Ball {
  /** unique in the round */
  key: string
  item: string
  /** what the ball shows: 'b', 'B', 'sh' */
  text: string
  case: Case
  right: boolean
}

export interface PopRound {
  mode: 'popName' | 'popSound' | 'otherCase' | 'trace' | 'draw'
  target: string
  /** the voice clip that asks (the letter's name, the pair's or the sequence's sound) */
  voice: string
  /** otherCase: the big letter that he sees, in the case that he must not pop */
  shown?: { item: string; text: string; case: Case }
  /** trace and draw: the case that he writes */
  writeCase?: Case
  balls: Ball[]
}

export interface MatchRound { mode: 'matchPairs'; target: string; voice: string; items: string[]; balls: Ball[] }
export interface MemoryRound { mode: 'memory'; target: string; voice: string; items: string[]; balls: Ball[] }
export type Round = PopRound | MatchRound | MemoryRound

/** right balls and wrong balls of a pop round */
export const RIGHT_BALLS = 3, WRONG_BALLS = 3
/** pairs of a match round, and of a memory round: the target and this many more at most */
export const MATCH_PAIRS_MAX = 3, MEMORY_PAIRS_MAX = 6

const other = (c: Case): Case => (c === 'lower' ? 'upper' : 'lower')
const textOf = (id: string, c: Case): string => itemOf(id)[c]

function pick<T>(rng: Rng, xs: readonly T[]): T {
  return xs[Math.floor(rng() * xs.length)]
}

function shuffle<T>(rng: Rng, xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** the case of a ball: lower only until upper case opens, then either */
const caseFor = (s: LetterPopState, rng: Rng): Case => (upperOpen(s) ? pick(rng, ['lower', 'upper'] as const) : 'lower')

/**
 * `carry`: the balls of the last pop round that are still on the field (not popped, not burst). A pop round keeps them where
 * they are and only adds what is missing, so the field never empties and refills at once. `serial` makes the new keys unique
 * (a kept ball keeps its key). A kept ball that is right for the new target counts as right.
 */
export function makeRound(s: LetterPopState, mode: Mode, target: string, rng: Rng, carry: readonly Ball[] = [], serial = 0): Round {
  const it = itemOf(target)
  const ball = (key: string, item: string, c: Case, right: boolean): Ball => ({ key, item, text: textOf(item, c), case: c, right })
  const fresh = (k: string) => `n${serial}${k}`

  if (mode === 'popName' || mode === 'popSound') {
    const kept = carry.map((b): Ball => ({ ...b, right: b.item === target }))
    const balls: Ball[] = [...kept]
    for (let i = kept.filter((b) => b.right).length; i < RIGHT_BALLS; i++) balls.push(ball(fresh(`r${i}`), target, caseFor(s, rng), true))
    const have = new Set(kept.filter((b) => !b.right).map((b) => b.item))
    const need = WRONG_BALLS - have.size
    if (need > 0) distractors(s, target, WRONG_BALLS, rng).filter((d) => !have.has(d)).slice(0, need).forEach((d, i) => balls.push(ball(fresh(`w${i}`), d, caseFor(s, rng), false)))
    return { mode, target, voice: it.voice, balls }
  }

  if (mode === 'otherCase') {
    const shownCase: Case = upperOpen(s) ? pick(rng, ['lower', 'upper'] as const) : 'lower'
    const c = other(shownCase)
    // a kept ball is right only if it is the target in the case that he must pop
    const kept = carry.map((b): Ball => ({ ...b, right: b.item === target && b.case === c }))
    const balls: Ball[] = [...kept]
    for (let i = kept.filter((b) => b.right).length; i < RIGHT_BALLS; i++) balls.push(ball(fresh(`r${i}`), target, c, true))
    const wrongKept = kept.filter((b) => !b.right)
    const have = new Set(wrongKept.map((b) => `${b.item}${b.case}`))
    let need = WRONG_BALLS - wrongKept.length
    // the same letter in the shown case is a test of "the other case": only for a letter that he already knows
    if (need > 0 && isKnown(s, target) && !have.has(`${target}${shownCase}`)) { balls.push(ball(fresh('same'), target, shownCase, false)); need-- }
    if (need > 0) distractors(s, target, WRONG_BALLS, rng).filter((d) => !have.has(`${d}${c}`)).slice(0, need).forEach((d, i) => balls.push(ball(fresh(`w${i}`), d, c, false)))
    return { mode, target, voice: it.voice, shown: { item: target, text: textOf(target, shownCase), case: shownCase }, balls }
  }

  if (mode === 'trace' || mode === 'draw') {
    const writeCase = caseFor(s, rng)
    const balls = [ball('r0', target, writeCase, true), ...distractors(s, target, 2, rng).map((d, i) => ball(`w${i}`, d, writeCase, false))]
    return { mode, target, voice: it.voice, writeCase, balls: shuffle(rng, balls) }
  }

  // matchPairs and memory: the target and some items that he has met, each as a lower and an upper ball
  const max = mode === 'matchPairs' ? MATCH_PAIRS_MAX : MEMORY_PAIRS_MAX
  const met = activeIds(s).filter((id) => id !== target && s.stats[id] && itemOf(id).kind !== 'seq')
  const items = [target, ...shuffle(rng, met).slice(0, max - 1)]
  // a round needs two pairs at least: a child with one met item gets one of the open items
  if (items.length < 2) items.push(...shuffle(rng, activeIds(s).filter((id) => id !== target && itemOf(id).kind !== 'seq')).slice(0, 1))
  const balls = items.flatMap((id) => [ball(`${id}-l`, id, 'lower', true), ball(`${id}-u`, id, 'upper', true)])
  return { mode, target, voice: it.voice, items, balls: shuffle(rng, balls) }
}
