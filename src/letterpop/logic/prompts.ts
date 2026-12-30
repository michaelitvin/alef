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
    case 'matchPairs': return ['lp-find-pairs']
    case 'memory': return ['lp-flip']
    case 'otherCase': return [r.voice, r.balls.find((b) => b.right)?.case === 'lower' ? 'lp-other-small' : 'lp-other-capital']
  }
}

/** after a finished round (a right one, or one that he needed help with): a short yes, picked at random, and nothing more: the child moves on (the parent: no need to say the name again) */
export function praiseOf(rng: Rng): string[] {
  return [`lp-yes-${1 + Math.floor(rng() * 3)}`]
}
