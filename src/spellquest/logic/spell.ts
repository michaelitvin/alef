// The Hebrew spell book's rounds (design Part 7, Hebrew): he hears a door word and drops the tile of each consonant-vowel
// syllable into its box (בַּ · יִ); the closing letter (ת) is printed, faint, and is not a box (the round's `tail`). The
// word's picture is on the page. The wrong tiles are syllables of opened items that differ in sound from every box and
// from each other: never a same-sound spelling (ת/ט, כּ/ק, ח/כ, ס/שׂ, א/ע, kamatz/patach), since by ear alone he cannot
// know which one a word uses. They are near the boxes first: a box's letter with another vowel, or another letter with a
// box's vowel (יָ, נִ for יִ). So there is no near tile. Mirrors the English one (src/spellquest/english/logic/spell.ts).
import type { SpellBox, SpellRound } from '../policies/spell'
import { WORDS, type Word } from '../data/words'
import { GROUPS, GROUP_MARKS, isAllowed, syllable, syllablesOfStage, type Syllable, type VowelGroup } from './content'
import { features, pickTarget } from './predict'
import { sameSound, shuffle, syllableChoice, type RoundCtx } from './rounds'

/** wrong tiles (the fixture's row: 2 boxes and 3 wrong tiles) */
const WRONG = 3
/** of the wrong tiles: this many near a box (its letter or its vowel), when there are */
const NEAR_BOX = 2

/** the vowel group he mixes up most with `g` (confusions.vowels, asked → tapped), else null */
function vowelPartner(ctx: RoundCtx, g: VowelGroup): VowelGroup | null {
  const row = ctx.confusions.vowels?.[g] ?? {}
  const best = Object.entries(row).filter(([k, n]) => k !== g && n > 0 && (GROUPS as string[]).includes(k)).sort((a, b) => b[1] - a[1])[0]
  return best ? (best[0] as VowelGroup) : null
}

/** the file of a picture (none: no picture) */
export type PictureOf = (key: string) => string | undefined

const tileOf = (s: Syllable): SpellBox => {
  const choice = syllableChoice(s)
  return { unit: s.id, text: s.text, soundId: s.soundId, choice }
}

/**
 * The spell book's round at his stage, or null when no word fits (a door word stores its syllables). The word is near the
 * aim (its features on the spell book).
 */
export function heSpellRound(ctx: RoundCtx, picture: PictureOf = () => undefined): SpellRound | null {
  const { rng, stage } = ctx
  const pool = WORDS.filter((w) => w.door && w.syllables?.length && w.stage <= Math.max(2, stage))
  if (!pool.length) return null
  const w: Word = pickTarget(rng, pool, (x) => features({ wordId: x.id }, 'spell'), ctx.tallies, ctx.recent)
  const syls = w.syllables!.map((s) => syllable(s.item, s.mark))
  const boxes = syls.map(tileOf)
  // one tile for each syllable (a repeated one keeps its one tile)
  const tiles: SpellBox[] = boxes.filter((b, i) => boxes.findIndex((x) => x.unit === b.unit) === i)
  const own = tiles.length
  const fits = (s: Syllable) => !tiles.some((t) => t.unit === s.id || sameSound(t.choice!, syllableChoice(s)))
  const opened = shuffle(rng, syllablesOfStage(Math.min(4, Math.max(1, stage)) as 1 | 2 | 3 | 4))
  // each box: its own letter with the vowel he mixes up most with the box's vowel (else a random other group)
  for (const b of syls) {
    if (tiles.length >= own + WRONG) break
    const first = vowelPartner(ctx, b.mark.group)
    const others = shuffle(rng, GROUPS.filter((g) => g !== b.mark.group && g !== first))
    for (const g of first ? [first, ...others] : others) {
      const cand = shuffle(rng, GROUP_MARKS[g].filter((m) => isAllowed(b.item.id, m))).map((m) => syllable(b.item.id, m)).find(fits)
      if (cand) { tiles.push(tileOf(cand)); break }
    }
  }
  const nearBox = (s: Syllable) => syls.some((b) => b.item.id === s.item.id || b.mark.group === s.mark.group)
  for (const s of opened) if (tiles.length < own + NEAR_BOX && nearBox(s) && fits(s)) tiles.push(tileOf(s))
  for (const s of opened) if (tiles.length < own + WRONG && fits(s)) tiles.push(tileOf(s))
  const file = picture(w.picture)
  const tail = w.syllables![w.syllables!.length - 1].tail
  return {
    word: w.id, wordVoice: `w-${w.id}`, boxes, tiles: shuffle(rng, tiles), mode: 'tiles',
    ...(tail ? { tail } : {}), ...(file ? { picture: file } : {}),
  }
}
