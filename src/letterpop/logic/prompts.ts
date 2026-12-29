// What the voice says to ask a round, and to praise it (voice ids: content/items.ts, data/lines.ts). Pure.
import type { Rng } from '../../shared/adaptive'
import type { Round } from './rounds'

/** the ids said, in order, to ask a round; the child may already play while they are spoken */
export function promptOf(r: Round): string[] {
  switch (r.mode) {
    case 'popName': return ['lp-pop-the', r.voice]
    case 'popSound': return [r.voice]
    case 'trace': return ['lp-trace-the', r.voice]
    case 'draw': return ['lp-draw-the', r.voice]
    case 'matchPairs': return ['lp-find-partner']
    case 'memory': return ['lp-flip']
    case 'otherCase': return [r.voice, r.balls.find((b) => b.right)?.case === 'lower' ? 'lp-other-little' : 'lp-other-big']
  }
}

/** after a right round: a short yes; for a letter that is still new to him, the name again too */
export function praiseOf(r: Round, confident: boolean, rng: Rng): string[] {
  const yes = `lp-yes-${1 + Math.floor(rng() * 3)}`
  return confident || r.mode === 'matchPairs' || r.mode === 'memory' ? [yes] : [yes, r.voice]
}
