// Every letter of the game, in both cases, can be written with the strokes that the course teaches: the checker that the
// writing board uses accepts them (the dots of i and j are not asked).
import { describe, expect, it } from 'vitest'
import { LetterChecker, splitMarks } from '../../spellquest/logic/recognizer'
import { isMark, latinStrokesOf } from '../../spellquest/english/data/strokes'

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')

describe('writing every letter', () => {
  for (const ch of [...LETTERS, ...LETTERS.map((l) => l.toUpperCase())]) {
    it(`accepts ${ch}`, () => {
      const def = splitMarks(latinStrokesOf(ch), isMark).body
      for (const variant of def.variants) {
        const c = new LetterChecker(def)
        let last = ''
        for (const st of variant) last = c.add(st.pts).kind
        expect(c.done, `${ch}: last verdict ${last}`).toBe(true)
      }
    })
  }
})
