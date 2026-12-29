// The modes (the parent's ideas of 2026-12-29) and when each opens. A mode opens by what the child knows, never by a switch.
import type { Rng } from '../../shared/adaptive'
import { itemOf, type ItemKind } from '../content/items'
import type { LetterPopState } from './state'
import { knownCount } from './state'
import type { Mode } from './types'

/** the order in which a new child meets the modes (the spec) */
export const MODE_ORDER: readonly Mode[] = ['popName', 'matchPairs', 'otherCase', 'memory', 'trace', 'draw', 'popSound']

/** the kinds of item that a mode can ask */
export const MODE_KINDS: Record<Mode, readonly ItemKind[]> = {
  popName: ['letter', 'pair'],
  matchPairs: ['letter', 'pair'],
  otherCase: ['letter', 'pair'],
  memory: ['letter', 'pair'],
  trace: ['letter'],
  draw: ['letter'],
  popSound: ['pair', 'seq'],
}

/** the items known before the mode opens, and the wins of an easier mode that it also needs */
const OPENS: Record<Mode, { known: number; needs?: { mode: Mode; wins: number } }> = {
  popName: { known: 0 },
  matchPairs: { known: 4 },
  otherCase: { known: 4 },
  memory: { known: 6 },
  trace: { known: 6 },
  draw: { known: 10, needs: { mode: 'trace', wins: 5 } },
  popSound: { known: 0 },
}

export function modeOpen(s: LetterPopState, mode: Mode): boolean {
  const o = OPENS[mode]
  if (knownCount(s) < o.known) return false
  return !o.needs || (s.wins[o.needs.mode] ?? 0) >= o.needs.wins
}

/** the modes that can ask this item now */
export const modesFor = (s: LetterPopState, itemId: string): Mode[] => {
  const kind = itemOf(itemId).kind
  return MODE_ORDER.filter((m) => MODE_KINDS[m].includes(kind) && modeOpen(s, m))
}

/**
 * The mode of the next round: one of those that can ask the item, never the mode just played when another one is open,
 * and a mode that has few wins counts more (so that a new mode is met soon, not buried by the first one).
 */
export function chooseMode(s: LetterPopState, itemId: string, rng: Rng, lastMode?: Mode): Mode {
  const all = modesFor(s, itemId)
  const pool = all.length > 1 && lastMode ? all.filter((m) => m !== lastMode) : all
  const w = pool.map((m) => 1 / (1 + (s.wins[m] ?? 0) / 4))
  let r = rng() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < pool.length; i++) {
    r -= w[i]
    if (r <= 0) return pool[i]
  }
  return pool[pool.length - 1] ?? 'popName'
}
