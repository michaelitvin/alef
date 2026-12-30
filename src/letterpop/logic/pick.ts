// The next item (aim: one mistake in five) and the wrong answers around it.
import { pickNearTarget, type Rng } from '../../shared/adaptive'
import { AVOID_LEVELS, avoidSet, dueRehearsal } from '../../shared/spacing'
import { lookalikes } from '../content/items'
import { activeIds, predicted, topConfusion, type LetterPopState } from './state'

/**
 * The item to ask next. A mistake that is due comes first. Otherwise the pick avoids the items asked in the last rounds
 * (and the mistakes that wait for their time), loosening step by step when the pool is small, and chooses the item whose
 * predicted mistake rate is nearest 1 in 5. `only` keeps the pick to the items that the chosen mode can ask.
 */
export function pickTarget(s: LetterPopState, rng: Rng, only?: (id: string) => boolean): string {
  const active = activeIds(s).filter((id) => !only || only(id))
  if (active.length === 0) throw new Error('no item can be asked')
  const due = dueRehearsal(s.spacing, (f) => active.includes(f))
  if (due) return due.fact
  for (let level = 0; level < AVOID_LEVELS.length; level++) {
    const avoid = avoidSet(s.spacing, level)
    const pool = active.filter((id) => !avoid.has(id))
    if (pool.length > 0) return pool[pickNearTarget(rng, pool.map((id) => predicted(s, id)))]
  }
  return active[0]
}

const shuffle = <T,>(rng: Rng, xs: T[]): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * `n` wrong answers for `target`, from items that the child has met (never an unknown letter: a wrong answer must test
 * the skill, not show a new thing). A look-alike is a wrong answer only when the child's own mistakes put it there:
 * the item he tapped most often instead of the target comes first. The rest are clearly different from the target.
 */
export function distractors(s: LetterPopState, target: string, n: number, rng: Rng): string[] {
  const met = activeIds(s).filter((id) => id !== target && s.stats[id])
  const lookalike = new Set(lookalikes(target))
  const out: string[] = []
  const confused = topConfusion(s, target)
  if (confused && met.includes(confused)) out.push(confused)
  const clear = shuffle(rng, met.filter((id) => !lookalike.has(id) && !out.includes(id)))
  for (const id of clear) if (out.length < n) out.push(id)
  // too few met items (a new child): take the other items of the open groups, again not look-alikes first
  if (out.length < n) {
    const rest = shuffle(rng, activeIds(s).filter((id) => id !== target && !out.includes(id)))
    rest.sort((a, b) => Number(lookalike.has(a)) - Number(lookalike.has(b)))
    for (const id of rest) if (out.length < n) out.push(id)
  }
  return out.slice(0, n)
}
