import { describe, expect, it } from 'vitest'
import { WORDS } from '../data/words'
import { strokesOf, type Pt } from '../data/strokes'
import { HOLD_VISITS, markFeature, decayHeld, noteDrawResult, drawFeature, drawWords, holdAfter, marksFor, needsDemo, scriptOf, splitWord } from './draw'
import { drawLayout } from './drawLayout'
import { judgeMarks, markTargets, type Box, type MarkSpec } from './recognizer'

const word = (id: string) => WORDS.find((w) => w.id === id)!
function seeded(seed: number) {
  let a = seed >>> 0
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 }
}

describe('drawing rounds at the last stage', () => {
  const L = (w: ReturnType<typeof word>) => splitWord(w, 'print').letter
  const lettersOf = (ws: ReturnType<typeof drawWords>) => ws.map(L)
  const allLetters = [...new Set(WORDS.map(L))]
  const f = (l: string) => drawFeature(l, 'print')
  /** every letter seen 6 times; the ones in `missed` mostly wrong */
  const tallyOf = (missed: string[]) => Object.fromEntries(allLetters.map((l) => [f(l), { seen: 6, wrong: missed.includes(l) ? 4 : 0 }]))
  const recentOf = (missed: string[]) => Object.fromEntries(allLetters.map((l) => [f(l), missed.includes(l) ? 'oxxx' : 'oooo']))
  it('a visit of 4 has 4 different letters', () => {
    for (let s = 1; s < 40; s++) expect(new Set(lettersOf(drawWords({ rng: seeded(s), tallies: {}, recent: {}, confusions: {}, stage: 4 }, 4))).size).toBe(4)
  })
  it('the first word has his best letter', () => {
    const missed = allLetters.filter((l) => l !== 'ב')
    for (let s = 1; s < 20; s++) {
      const ws = drawWords({ rng: seeded(s), tallies: tallyOf(missed), recent: recentOf(missed), confusions: {}, stage: 4 }, 4)
      expect(L(ws[0])).toBe('ב')
    }
  })
  it('the 2nd word is the weakest not-held word, by its letter and its first marks together', () => {
    const tallies = (extra: Record<string, { seen: number; wrong: number }>) => ({ ...tallyOf([]), ...extra })
    const mk = markFeature({ zone: 'under', shape: 'T' })
    const kam = WORDS.filter((w) => w.first.mark === 'kamatz' && L(w) !== 'ב')
    // every letter is fine, but the kamatz mark failed 8 of 8 times: a kamatz word comes second
    for (let s = 1; s < 30; s++) {
      const ws = drawWords({ rng: seeded(s), tallies: tallies({ [mk]: { seen: 8, wrong: 8 } }), recent: {}, confusions: {}, stage: 4 }, 4)
      expect(ws[1].first.mark).toBe('kamatz')
      expect(kam.length).toBeGreaterThan(0)
    }
    // a weak letter: its word comes second (the first is the best letter)
    for (let s = 1; s < 30; s++) {
      const ws = drawWords({ rng: seeded(s), tallies: tallyOf(['ק']), recent: recentOf(['ק']), confusions: {}, stage: 4 }, 4)
      expect(L(ws[1])).toBe('ק')
      expect(L(ws[0])).not.toBe('ק')
    }
    // a held weak letter is skipped; the next weakest comes second
    for (let s = 1; s < 30; s++) {
      const ws = drawWords({ rng: seeded(s), tallies: tallyOf(['ק', 'ל']), recent: recentOf(['ק', 'ל']), confusions: {}, stage: 4, held: { ק: 2 } }, 4)
      expect(lettersOf(ws)).not.toContain('ק')
      expect(L(ws[1])).toBe('ל')
    }
  })
  it('below stage 4 the 2nd word is not picked for its weakness', () => {
    let weakSecond = 0
    for (let s = 1; s < 60; s++) if (L(drawWords({ rng: seeded(s), tallies: tallyOf(['ק']), recent: recentOf(['ק']), confusions: {}, stage: 3 }, 4)[1]) === 'ק') weakSecond++
    expect(weakSecond).toBeLessThan(59)
  })
  it('at most 1 weak letter a visit', () => {
    const weak = allLetters.slice(0, 5)
    for (let s = 1; s < 40; s++) {
      const ws = drawWords({ rng: seeded(s), tallies: tallyOf(weak), recent: recentOf(weak), confusions: {}, stage: 4 }, 4)
      expect(lettersOf(ws).filter((l) => weak.includes(l)).length).toBeLessThanOrEqual(1)
    }
  })
  it('a held letter is not offered; below stage 4 the hold and the weak limit are not used', () => {
    for (let s = 1; s < 40; s++) expect(lettersOf(drawWords({ rng: seeded(s), tallies: {}, recent: {}, confusions: {}, stage: 4, held: { ג: 2, ב: 1 } }, 4))).not.toContain('ג')
    let held = 0
    for (let s = 1; s < 60; s++) if (lettersOf(drawWords({ rng: seeded(s), tallies: {}, recent: {}, confusions: {}, stage: 3, held: { ג: 2 } }, 4)).includes('ג')) held++
    expect(held).toBeGreaterThan(0)
  })
  it('the hold: two misses in a row judged by the new judge hold the letter for 3 visits, then it is offered again', () => {
    expect(holdAfter({}, 'ג', 'oxx')).toEqual({ ג: HOLD_VISITS })
    expect(holdAfter({}, 'ג', 'xox')).toEqual({})
    expect(holdAfter({}, 'ג', 'x')).toEqual({})
    let h: Record<string, number> = { ג: HOLD_VISITS }
    for (let v = 1; v <= HOLD_VISITS; v++) { expect(h.ג).toBeGreaterThan(0); h = decayHeld(h) }
    expect(h).toEqual({})
  })
  it('the new judge\'s record keeps the last 3 results of a letter', () => {
    let r: Record<string, string> = {}
    for (const m of [true, false, true, true]) r = noteDrawResult(r, 'ג', m)
    expect(r).toEqual({ ג: 'oxx' })
  })
  it('the first word has his best letter among the letters he has drawn; with none drawn it is any letter', () => {
    // only ב has been drawn (a few misses); every other letter is unseen and predicts 0, but he never drew it
    const tallies = { [f('ב')]: { seen: 6, wrong: 2 } }
    for (let s = 1; s < 30; s++) expect(L(drawWords({ rng: seeded(s), tallies, recent: { [f('ב')]: 'ooxo' }, confusions: {}, stage: 4 }, 4)[0])).toBe('ב')
    const firsts = new Set<string>()
    for (let s = 1; s < 60; s++) firsts.add(L(drawWords({ rng: seeded(s), tallies: {}, recent: {}, confusions: {}, stage: 4 }, 4)[0]))
    expect(firsts.size).toBeGreaterThan(1)
  })
  it('the old judge\'s misses (about 7 in 10) do not make every letter weak, and no letter is held by them', () => {
    const tallies = Object.fromEntries(allLetters.map((l) => [f(l), { seen: 10, wrong: 7 }]))
    const recent = Object.fromEntries(allLetters.map((l) => [f(l), 'oxxox']))
    // a parent's real shape also has letters he drew right: those must lead and fill the visit
    const good = allLetters.slice(0, 6)
    for (const l of good) { tallies[f(l)] = { seen: 10, wrong: 1 }; recent[f(l)] = 'ooooo' }
    for (let s = 1; s < 40; s++) {
      const ws = lettersOf(drawWords({ rng: seeded(s), tallies, recent, confusions: {}, stage: 4 }, 4))
      expect(new Set(ws).size).toBe(4)
      expect(ws.filter((l) => !good.includes(l)).length).toBeLessThanOrEqual(1)
    }
    // one more miss after the old record holds nothing: only the new judge's results count
    expect(holdAfter({}, 'ג', '')).toEqual({})
    expect(holdAfter({}, 'ג', noteDrawResult({}, 'ג', true).ג)).toEqual({})
  })
})

describe('drawing rounds', () => {
  it('3 words a visit, each with another first letter', () => {
    for (let s = 1; s < 30; s++) {
      const ws = drawWords({ rng: seeded(s), tallies: {}, recent: {}, confusions: {} })
      expect(ws.length).toBe(3)
      const letters = ws.map((w) => splitWord(w, 'print').letter)
      expect(new Set(letters).size).toBe(3)
    }
  })
  it('prefers words whose first letter he mixes up or drew wrong', () => {
    const count = (ctx: Omit<Parameters<typeof drawWords>[0], 'rng'>) => {
      let n = 0
      for (let s = 1; s < 200; s++) n += drawWords({ ...ctx, rng: seeded(s) }).filter((w) => splitWord(w, 'print').letter === 'ד').length
      return n
    }
    const plain = count({ tallies: {}, recent: {}, confusions: {} })
    expect(count({ tallies: {}, recent: {}, confusions: { dalet: { resh: 6 } } })).toBeGreaterThan(plain * 1.4)
    expect(count({ tallies: { [drawFeature('ד', 'print')]: { seen: 4, wrong: 3 } }, recent: { [drawFeature('ד', 'print')]: 'xxo' }, confusions: {} })).toBeGreaterThan(plain * 1.4)
  })
  it('scriptOf: the print screen draws in print, the handwriting screen in handwriting', () => {
    expect(scriptOf('draw')).toBe('print')
    expect(scriptOf('draw-hand')).toBe('hand')
  })
  it('splits the word: the slot letter, a bare vav when the vowel sits on it, the rest', () => {
    expect(splitWord(word('camel'), 'print')).toEqual({ letter: 'ג', vav: false, rest: 'מָל'.normalize('NFC') })
    expect(splitWord(word('fox'), 'print')).toEqual({ letter: 'ש', vav: true, rest: 'עָל'.normalize('NFC') })
    expect(splitWord(word('bus'), 'print').vav).toBe(true)
    // the handwriting font has no nikkud: the rest shows its letters only
    expect(splitWord(word('camel'), 'hand')).toEqual({ letter: 'ג', vav: false, rest: 'מל' })
  })
  it('marks: none at stage 1; then the dagesh, the ש dot, then the vowel', () => {
    expect(marksFor(word('ball'), 1)).toEqual([])
    expect(marksFor(word('ball'), 2)).toEqual([{ zone: 'inside', shape: 'dot' }, { zone: 'under', shape: 'bar' }])
    expect(marksFor(word('fox'), 2)).toEqual([{ zone: 'above-right', shape: 'dot' }, { zone: 'vav-left', shape: 'dot' }])
    expect(marksFor(word('camel'), 2)).toEqual([{ zone: 'under', shape: 'T' }])
    expect(marksFor(word('carrot'), 2)).toEqual([{ zone: 'under', shape: 'dots3-tri' }])
    expect(marksFor(word('book'), 2)).toEqual([{ zone: 'under', shape: 'dots2' }])
    expect(marksFor(word('tent'), 2)).toEqual([{ zone: 'above-left', shape: 'dot' }])
    expect(marksFor(word('bus'), 2)).toEqual([{ zone: 'vav-above', shape: 'dot' }])
    expect(marksFor(word('lemon'), 2)).toEqual([{ zone: 'under', shape: 'dot' }])
    // the game shows no dagesh in ד (only בּ כּ פּ change their sound)
    expect(marksFor(word('door'), 2)).toEqual([{ zone: 'under', shape: 'dots3-tri' }])
  })
  it('the demo plays for a letter not drawn yet in that script, or drawn wrong recently', () => {
    expect(needsDemo('ד', 'print', {}, {})).toBe(true)
    const f = drawFeature('ד', 'print')
    expect(needsDemo('ד', 'print', { [f]: { seen: 3, wrong: 0 } }, { [f]: 'ooo' })).toBe(false)
    expect(needsDemo('ד', 'print', { [f]: { seen: 3, wrong: 1 } }, { [f]: 'oxo' })).toBe(true)
    expect(needsDemo('ד', 'hand', { [f]: { seen: 3, wrong: 0 } }, { [f]: 'ooo' })).toBe(true)
  })
})

describe('drawing marks in any order (the parent: שׁוּעָל, פַּרְפַּר)', () => {
  const perms = <T,>(a: T[]): T[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])))
  const boxOf = (ps: Pt[]): Box => ({ left: Math.min(...ps.map((p) => p[0])), right: Math.max(...ps.map((p) => p[0])), top: Math.min(...ps.map((p) => p[1])), bottom: Math.max(...ps.map((p) => p[1])) })
  /** the bare vav's box as the fonts have it (Sigalit 0.55 wide, Dana Yad 0.44), where the layout puts it */
  const vavOf = (id: string, script: 'print' | 'hand') => {
    const w = word(id)
    const sp = splitWord(w, script)
    const marks = marksFor(w, 3)
    const L = drawLayout({ ...sp, script, def: strokesOf(sp.letter, script), marksAbove: marks.some((m) => m.zone.startsWith('above') || m.zone === 'vav-above'), marksUnder: marks.some((m) => m.zone === 'under') })
    if (!L.vav) return undefined
    const r = L.vav.box.right
    return { ...L.vav.box, left: r - (script === 'print' ? 0.55 : 0.44) }
  }
  // every drawing word whose first syllable has more than one mark: the ש dot and the shuruk on the next letter, the
  // dagesh and the vowel under the same letter (בּ כּ פּ with patach, segol, kamatz)
  const multi = WORDS.filter((w) => marksFor(w, 3).length > 1)
  it('the words with more than one mark are known', () => {
    expect(multi.map((w) => w.id).sort()).toEqual(['ball', 'banana', 'butterfly', 'cow', 'crown', 'dog', 'flashlight', 'fox', 'house', 'sheep'])
  })
  for (const script of ['print', 'hand'] as const) {
    it(`${script}: every part of every mark in every order passes, on his own letter (each form of it), drawn a bit off the hand's place`, () => {
      for (const w of multi) {
        const sp = splitWord(w, script)
        const specs = marksFor(w, 3)
        const vav = vavOf(w.id, script)
        for (const [vi, v] of strokesOf(sp.letter, script).variants.entries()) for (const [dy, k] of [[0, 1], [-0.15, 0.85], [0.2, 1.1]] as const) {
          const letter = boxOf(v.flatMap((st) => st.pts).map(([x, y]): Pt => [x * k, y * k + dy]))
          const boxes = { letter, vav }
          for (const [ox, oy] of [[0, 0], [0.05, -0.04], [-0.05, 0.05]] as const) {
            const parts = markTargets(specs, boxes).map((st) => st.map(([x, y]): Pt => [x + ox, y + oy]))
            for (const o of perms(parts)) {
              const strokes = o.map((st) => (st.length === 1 ? [st[0], [st[0][0] + 0.02, st[0][1] + 0.02] as Pt] : st))
              expect(judgeMarks(strokes, specs, boxes).state, `${w.id} ${script} v${vi + 1} ${dy} ${k} ${ox}`).toBe('ok')
              // not all of them yet: never wrong, he goes on
              expect(judgeMarks(strokes.slice(0, -1), specs, boxes).state, `${w.id} ${script} part`).toBe('more')
            }
          }
        }
      }
    })
  }
  it('שׁוּעָל: the ש dot and the shuruk, either first, in print and handwriting', () => {
    for (const script of ['print', 'hand'] as const) {
      const specs = marksFor(word('fox'), 3)
      const letter = boxOf(strokesOf('ש', script).variants[0].flatMap((st) => st.pts))
      const boxes = { letter, vav: vavOf('fox', script) }
      const [dot, shuruk] = markTargets(specs, boxes)
      expect(judgeMarks([dot, shuruk], specs, boxes).state, script).toBe('ok')
      expect(judgeMarks([shuruk, dot], specs, boxes).state, script).toBe('ok')
      expect(judgeMarks([shuruk], specs, boxes).state, script).toBe('more')
      expect(judgeMarks([dot], specs, boxes).state, script).toBe('more')
      // really wrong stays wrong: the ש dot on the left (a sin), a dot under the ש, two dots by the vav
      expect(judgeMarks([[[letter.left + 0.05, letter.top - 0.2]], shuruk], specs, boxes).state, script).toBe('wrong')
      expect(judgeMarks([shuruk, [[(letter.left + letter.right) / 2, letter.bottom + 0.3]]], specs, boxes).state, script).toBe('wrong')
      expect(judgeMarks([shuruk, [[shuruk[0][0] - 0.1, shuruk[0][1] + 0.1]]], specs, boxes).state, script).toBe('wrong')
    }
  })
  it('פַּרְפַּר: the dagesh and the patach (or a kamatz), either first, on a פ in two strokes or in one from the centre', () => {
    for (const script of ['print', 'hand'] as const) for (const v of strokesOf('פ', script).variants) {
      const letter = boxOf(v.flatMap((st) => st.pts))
      for (const vowel of [{ zone: 'under', shape: 'bar' }, { zone: 'under', shape: 'T' }] as MarkSpec[]) {
        const specs: MarkSpec[] = [{ zone: 'inside', shape: 'dot' }, vowel]
        const parts = markTargets(specs, { letter })
        for (const o of perms(parts)) expect(judgeMarks(o, specs, { letter }).state, `${script} ${vowel.shape} ${v.length}`).toBe('ok')
        // the dagesh under the letter (a second vowel part) and the vowel inside it are wrong
        expect(judgeMarks([parts[1], [[(letter.left + letter.right) / 2, letter.bottom + 0.6]]], specs, { letter }).state).not.toBe('ok')
      }
    }
    expect(marksFor(word('butterfly'), 3)).toEqual([{ zone: 'inside', shape: 'dot' }, { zone: 'under', shape: 'bar' }])
  })
  it('a part that fits two places goes to the nearest one still owed, so the order never matters (שׂ with וֹ)', () => {
    // the sin dot (above the ש's left) and the cholam male (above the next vav) can share some room between them
    const letter: Box = { left: 0, right: 1, top: 0, bottom: 1 }
    const vav: Box = { left: -0.6, right: -0.35, top: 0, bottom: 1 }
    const specs: MarkSpec[] = [{ zone: 'above-left', shape: 'dot' }, { zone: 'vav-above', shape: 'dot' }]
    const between: Pt[] = [[-0.33, -0.2]]
    const sin: Pt[] = [[0.2, -0.2]]
    const cholam: Pt[] = [[-0.5, -0.2]]
    expect(judgeMarks([between, sin], specs, { letter, vav }).state).toBe('ok')
    expect(judgeMarks([sin, between], specs, { letter, vav }).state).toBe('ok')
    expect(judgeMarks([cholam, between], specs, { letter, vav }).state).toBe('ok')
    expect(judgeMarks([between, cholam], specs, { letter, vav }).state).toBe('ok')
    // a third dot is one too many
    expect(judgeMarks([sin, between, cholam], specs, { letter, vav }).state).toBe('wrong')
  })
})
