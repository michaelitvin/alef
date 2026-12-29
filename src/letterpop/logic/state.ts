// What the game knows about the child: one tally per item, the spacing of repeats, the streak that skips a group, and
// his confusions by direction (asked, tapped). Plain data: it is the save's body. All rules here are pure.
import { RECENT_KEEP, predictedMistakeRate, pushRecent, type Rng } from '../../shared/adaptive'
import { SPACING_START, afterRound, type Mark, type Spacing } from '../../shared/spacing'
import { ITEMS, itemOf, lookalikes, seqPair } from '../content/items'
import { DEFAULT_GROUPS } from './order'
import type { Mode } from './types'

export interface Stat { seen: number; wrong: number; timeout: number; recent: string }

export interface LetterPopState {
  v: 1
  stats: Record<string, Stat>
  spacing: Spacing
  /** right answers in a row (a placement: 10 open the next group at once) */
  streak: number
  /** groups opened by a streak, above those that the known items opened */
  bonusGroups: number
  /** the item asked last */
  last?: string
  /** confusions[asked][tapped] = how often */
  confusions: Record<string, Record<string, number>>
  /** how many times each mode was won (a mode can need the wins of an easier one) */
  wins: Partial<Record<Mode, number>>
}

export const START_STATE: LetterPopState = { v: 1, stats: {}, spacing: SPACING_START, streak: 0, bonusGroups: 0, confusions: {}, wins: {} }

/** an item is known after this many answers, when its predicted mistake rate is low */
export const KNOWN_MIN_SEEN = 3
export const KNOWN_MAX_RATE = 0.2
/** the next group opens when all but this many items of the last open group are known */
export const GROUP_SLACK = 1
/** right answers in a row that open the next group at once */
export const PLACEMENT_STREAK = 10
/** the prior mistake rate of an item that was never asked, and of one that has just opened */
export const PRIOR_NEW = 0.3, PRIOR_SEEN = 0.25

export const statOf = (s: LetterPopState, id: string): Stat | undefined => s.stats[id]
export const predicted = (s: LetterPopState, id: string): number => predictedMistakeRate(s.stats[id], s.stats[id]?.recent ?? '', s.stats[id] ? PRIOR_SEEN : PRIOR_NEW)

export function isKnown(s: LetterPopState, id: string): boolean {
  const st = s.stats[id]
  return !!st && st.seen >= KNOWN_MIN_SEEN && predicted(s, id) <= KNOWN_MAX_RATE
}

export const knownCount = (s: LetterPopState, kind?: 'letter' | 'pair' | 'seq'): number =>
  ITEMS.filter((i) => (!kind || i.kind === kind) && isKnown(s, i.id)).length

/** how many groups are open: the first, each next one after the last open group is mostly known, and the streak's bonus */
export function openGroups(s: LetterPopState): number {
  let n = 1
  while (n < DEFAULT_GROUPS.length) {
    const g = DEFAULT_GROUPS[n - 1]
    const known = g.filter((id) => isKnown(s, id)).length
    if (known < g.length - GROUP_SLACK) break
    n++
  }
  return Math.min(DEFAULT_GROUPS.length, n + s.bonusGroups)
}

/**
 * The items that can be asked now: those in the open groups, except
 * - a look-alike of a letter that was introduced and is not known yet (b waits while p is new: one at a time), and
 * - a sequence while its pair is not known.
 */
export function activeIds(s: LetterPopState): string[] {
  const open = DEFAULT_GROUPS.slice(0, openGroups(s)).flat()
  return open.filter((id) => {
    const it = itemOf(id)
    if (it.kind === 'seq') return isKnown(s, seqPair(id))
    if (s.stats[id]) return true
    return !lookalikes(id).some((o) => s.stats[o] && !isKnown(s, o))
  })
}

/** whether the child may now see upper case (the parent, 2026-12-29: lower first, upper after 4 known items) */
export const UPPER_AFTER = 4
export const upperOpen = (s: LetterPopState): boolean => knownCount(s) >= UPPER_AFTER

/**
 * The state after an answer on `id`. A right answer is 'o', a mistake 'x', a time-out 't'; a demo round has no mark.
 * `tapped` is the item he chose instead, for a mistake.
 */
export function afterAnswer(s: LetterPopState, id: string, mark: Mark | undefined, rng: Rng, tapped?: string, mode?: Mode): LetterPopState {
  const spacing = afterRound(s.spacing, id, mark, rng)
  if (!mark) return { ...s, spacing, last: id }
  const st = s.stats[id] ?? { seen: 0, wrong: 0, timeout: 0, recent: '' }
  const next: Stat = {
    seen: st.seen + 1,
    wrong: st.wrong + (mark === 'x' ? 1 : 0),
    timeout: st.timeout + (mark === 't' ? 1 : 0),
    recent: pushRecent(st.recent, mark !== 'o').slice(-RECENT_KEEP),
  }
  const confusions = { ...s.confusions }
  if (mark === 'x' && tapped && tapped !== id) confusions[id] = { ...(confusions[id] ?? {}), [tapped]: (confusions[id]?.[tapped] ?? 0) + 1 }
  const streak = mark === 'o' ? s.streak + 1 : 0
  let bonusGroups = s.bonusGroups
  let streakNow = streak
  if (streak >= PLACEMENT_STREAK && openGroups(s) < DEFAULT_GROUPS.length) {
    bonusGroups += 1
    streakNow = 0
  }
  const wins = mark === 'o' && mode ? { ...s.wins, [mode]: (s.wins[mode] ?? 0) + 1 } : s.wins
  return { ...s, stats: { ...s.stats, [id]: next }, spacing, streak: streakNow, bonusGroups, last: id, confusions, wins }
}

/** his most frequent wrong tap for `id`, if any */
export function topConfusion(s: LetterPopState, id: string): string | undefined {
  const row = s.confusions[id]
  if (!row) return undefined
  return Object.entries(row).sort((a, b) => b[1] - a[1])[0]?.[0]
}
