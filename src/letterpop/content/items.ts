// What Letter Pop teaches: the 26 letters (asked by NAME), the letter pairs that make one sound (asked by SOUND, a pair has
// no name a child knows) and short sound sequences (a pair and a vowel: sha, che). Reused: the English course's sound units
// and voice ids (src/spellquest/english/content). Data only, so a node script can read it.
import { UNITS } from '../../spellquest/english/content/units.ts'
import { letterName, soundVoice } from '../../spellquest/english/content/voiceIds.ts'

export type ItemKind = 'letter' | 'pair' | 'seq'

export interface Item {
  /** the lower-case spelling: 'b', 'sh', 'sha'; also the key of the save */
  id: string
  kind: ItemKind
  /** the voice clip id that asks for it (a letter: its name; a pair: its sound; a sequence: the sequence) */
  voice: string
  lower: string
  upper: string
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')
/** the pairs of the parent's list (ch sh th, ea ou) and the rest of the English course's pairs and teams; `au` is not in the course (the parent, 2026-12-29) */
export const PAIR_IDS = ['sh', 'ch', 'th', 'wh', 'qu', 'ck', 'ng', 'nk', 'ee', 'oo', 'oa', 'ow', 'ou', 'oi', 'oy', 'aw', 'ai', 'ay', 'ea', 'igh'] as const
/** the first sequences: a pair that is learned early, then a vowel */
export const SEQ_PAIRS = ['sh', 'ch', 'th'] as const
export const VOWELS = ['a', 'e', 'i', 'o', 'u'] as const

export const seqVoice = (id: string): string => 'sq-' + id

const pairVoice = (id: string): string => {
  const u = UNITS.find((x) => x.id === id && !x.secondOf)
  if (!u) throw new Error(`no sound unit for the pair "${id}"`)
  return soundVoice(u)
}

export const ITEMS: Item[] = [
  ...LETTERS.map((l): Item => ({ id: l, kind: 'letter', voice: letterName(l), lower: l, upper: l.toUpperCase() })),
  ...PAIR_IDS.map((p): Item => ({ id: p, kind: 'pair', voice: pairVoice(p), lower: p, upper: p.toUpperCase() })),
  ...SEQ_PAIRS.flatMap((p) => VOWELS.map((v): Item => ({ id: p + v, kind: 'seq', voice: seqVoice(p + v), lower: p + v, upper: (p + v).toUpperCase() }))),
]

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]))
export const itemOf = (id: string): Item => {
  const it = BY_ID.get(id)
  if (!it) throw new Error(`unknown Letter Pop item "${id}"`)
  return it
}

/** letters that a child mixes up: they are never wrong answers for each other until the child's own mistakes say so */
const LOOKALIKE_SETS: readonly (readonly string[])[] = [['b', 'd', 'p', 'q'], ['n', 'u'], ['m', 'w'], ['g', 'q']]

/** the items that look or sound like `id`: letters of one look-alike set; pairs and sequences that share a letter with it */
export function lookalikes(id: string): string[] {
  const it = itemOf(id)
  if (it.kind === 'letter') return [...new Set(LOOKALIKE_SETS.filter((s) => s.includes(id)).flat())].filter((x) => x !== id)
  const share = (a: string, b: string) => [...a].some((ch) => b.includes(ch))
  return ITEMS.filter((o) => o.id !== id && o.kind === it.kind && share(o.id, id)).map((o) => o.id)
}

/** letters whose two cases have one shape (c C, o O): matching the cases is easy */
export const CASE_TWINS: readonly string[] = ['c', 'k', 'o', 'p', 's', 'u', 'v', 'w', 'x', 'z']

/** for a sequence: the pair that it starts with */
export const seqPair = (id: string): string => id.slice(0, id.length - 1)
