import { describe, expect, it } from 'vitest'
import { seeded, knowing } from '../testkit'
import { activeIds, afterAnswer, isKnown, knownCount, openGroups, PLACEMENT_STREAK, START_STATE, topConfusion, upperOpen } from './state'
import { distractors, pickTarget } from './pick'
import { chooseMode, modeOpen, modesFor } from './modes'
import { makeRound, RIGHT_BALLS } from './rounds'
import { lookalikes } from '../content/items'

describe('what is open', () => {
  it('starts with the first six letters only', () => {
    expect(activeIds(START_STATE).sort()).toEqual(['a', 'm', 's', 'n', 'p', 't'].sort())
  })
  it('opens the next group when all but one letter of the last one are known', () => {
    expect(openGroups(knowing(['a', 'm', 's', 't']))).toBe(1)
    expect(openGroups(knowing(['a', 'm', 's', 't', 'p']))).toBe(2)
  })
  it('a streak of right answers opens a group at once (a placement)', () => {
    const rng = seeded(1)
    let s = START_STATE
    for (let i = 0; i < PLACEMENT_STREAK; i++) s = afterAnswer(s, 'a', 'o', rng)
    expect(openGroups(s)).toBe(2)
    expect(s.streak).toBe(0)
  })
  it('keeps a look-alike back while its twin is new: b waits for p', () => {
    const base = knowing(['a', 'm', 's', 't', 'n', 'i', 'o', 'u', 'e', 'c', 'f', 'g', 'h', 'r', 'l'])
    const withNewP = afterAnswer(base, 'p', 'x', seeded(1))
    expect(isKnown(withNewP, 'p')).toBe(false)
    expect(activeIds(withNewP)).not.toContain('b')
    expect(activeIds(knowing(['p'], 4, base))).toContain('d')
  })
  it('opens a sequence only after its pair is known', () => {
    let s = knowing(['a', 'm', 's', 't', 'p', 'n', 'i', 'o', 'u', 'e', 'c', 'f', 'g', 'h', 'r', 'l', 'd', 'b', 'k', 'w', 'j', 'y', 'v', 'z', 'x', 'q', 'sh', 'ch', 'th', 'wh', 'qu', 'ck', 'ng', 'nk', 'ee', 'oo', 'oa', 'ow', 'ou', 'oi', 'oy', 'aw', 'ai', 'ay', 'ea', 'igh'].filter((x) => x !== 'sh'))
    expect(activeIds(s)).not.toContain('sha')
    s = knowing(['sh'], 4, s)
    expect(activeIds(s)).toContain('sha')
  })
  it('lower case first; upper after four known items', () => {
    expect(upperOpen(knowing(['a', 'm', 's']))).toBe(false)
    expect(upperOpen(knowing(['a', 'm', 's', 't']))).toBe(true)
  })
})

describe('the answers', () => {
  it('a mistake counts, records the confusion by direction, and ends the streak', () => {
    const rng = seeded(2)
    let s = afterAnswer(START_STATE, 'a', 'o', rng)
    s = afterAnswer(s, 'a', 'x', rng, 'e')
    expect(s.stats.a).toMatchObject({ seen: 2, wrong: 1 })
    expect(s.confusions.a.e).toBe(1)
    expect(topConfusion(s, 'a')).toBe('e')
    expect(s.streak).toBe(0)
  })
  it('a demo round teaches nothing', () => {
    const s = afterAnswer(START_STATE, 'a', undefined, seeded(1))
    expect(s.stats.a).toBeUndefined()
    expect(s.last).toBe('a')
  })
  it('knows an item after three answers with few mistakes', () => {
    expect(knownCount(knowing(['a'], 2))).toBe(0)
    expect(knownCount(knowing(['a'], 3))).toBe(1)
  })
})

describe('the pick', () => {
  it('never asks the same item twice in a row, over many rounds', () => {
    const rng = seeded(3)
    let s = START_STATE
    let last = ''
    for (let i = 0; i < 80; i++) {
      const id = pickTarget(s, rng)
      expect(id).not.toBe(last)
      last = id
      s = afterAnswer(s, id, rng() < 0.2 ? 'x' : 'o', rng)
    }
  })
  it('brings a mistake back after a few rounds, not at once', () => {
    const rng = seeded(4)
    let s = afterAnswer(START_STATE, 'a', 'x', rng)
    const seen: string[] = []
    for (let i = 0; i < 12; i++) {
      const id = pickTarget(s, rng)
      seen.push(id)
      s = afterAnswer(s, id, 'o', rng)
    }
    expect(seen[0]).not.toBe('a')
    expect(seen[1]).not.toBe('a')
    expect(seen).toContain('a')
  })
  it('gives wrong answers from met items, never a look-alike unless he confuses them', () => {
    const base = knowing(['a', 'm', 's', 't', 'n', 'i', 'o', 'u', 'e', 'p', 'c', 'f', 'g', 'h', 'r', 'l', 'b', 'd'])
    for (let seed = 1; seed < 30; seed++) {
      const wrongs = distractors(base, 'b', 3, seeded(seed))
      expect(wrongs.some((w) => lookalikes('b').includes(w))).toBe(false)
      expect(wrongs).not.toContain('b')
    }
    const confused = afterAnswer(base, 'b', 'x', seeded(1), 'd')
    expect(distractors(confused, 'b', 3, seeded(5))[0]).toBe('d')
  })
})

describe('the modes', () => {
  it('opens by what the child knows', () => {
    expect(modeOpen(START_STATE, 'popName')).toBe(true)
    expect(modeOpen(START_STATE, 'matchPairs')).toBe(false)
    expect(modeOpen(knowing(['a', 'm', 's', 't']), 'matchPairs')).toBe(true)
    expect(modeOpen(knowing(['a', 'm', 's', 't', 'p', 'n', 'i', 'o', 'u', 'e']), 'draw')).toBe(false)
  })
  it('asks letters in every kind of letter mode and sequences only by sound', () => {
    expect(modesFor(START_STATE, 'a')).toEqual(['popName'])
    const s = knowing(['a', 'm', 's', 't', 'p', 'n', 'sh'])
    expect(modesFor(s, 'sha')).toEqual(['popSound'])
  })
  it('does not repeat the last mode when another is open', () => {
    const s = knowing(['a', 'm', 's', 't', 'p', 'n'])
    for (let seed = 1; seed < 20; seed++) expect(chooseMode(s, 'a', seeded(seed), 'popName')).not.toBe('popName')
  })
})

describe('the rounds', () => {
  const s = knowing(['a', 'm', 's', 't', 'p', 'n'])
  it('a pop round has the right balls, the wrong ones, and the voice of the letter', () => {
    const r = makeRound(s, 'popName', 'a', seeded(1))
    expect(r.voice).toBe('ln-a')
    expect(r.balls.filter((b) => b.right)).toHaveLength(RIGHT_BALLS)
    expect(r.balls.filter((b) => b.item === 'a' && !b.right)).toHaveLength(0)
    expect(new Set(r.balls.map((b) => b.key)).size).toBe(r.balls.length)
  })
  it('keeps the balls that are left, makes a kept ball of the new target right, and adds only what is missing', () => {
    const first = makeRound(s, 'popName', 'a', seeded(1))
    // the right balls are popped; the wrong ones stay
    const left = first.balls.filter((b) => !b.right)
    const next = makeRound(s, 'popName', left[0].item, seeded(5), left, 1)
    for (const b of left) expect(next.balls.find((x) => x.key === b.key)?.item).toBe(b.item)
    expect(next.balls.find((x) => x.key === left[0].key)?.right).toBe(true)
    expect(next.balls.filter((b) => b.right)).toHaveLength(RIGHT_BALLS)
    expect(next.balls.filter((b) => !b.right).length).toBeLessThanOrEqual(3)
    expect(new Set(next.balls.map((b) => b.key)).size).toBe(next.balls.length)
    // the next round after that does not reuse a new key
    const third = makeRound(s, 'popName', 'm', seeded(6), next.balls.filter((b) => !b.right), 2)
    expect(new Set(third.balls.map((b) => b.key)).size).toBe(third.balls.length)
  })
  it('shows lower case only until upper case opens', () => {
    const young = knowing(['a', 'm'])
    const r = makeRound(young, 'popName', 'a', seeded(1))
    expect(r.balls.every((b) => b.case === 'lower')).toBe(true)
  })
  it('the other-case round shows one case and its right balls have the other', () => {
    const r = makeRound(s, 'otherCase', 'a', seeded(2))
    if (r.mode !== 'otherCase') throw new Error('mode')
    expect(r.shown?.case).not.toBe(r.balls.find((b) => b.right)?.case)
    expect(r.balls.filter((b) => b.right).every((b) => b.item === 'a')).toBe(true)
  })
  it('a match or memory round has a lower and an upper ball for each item, two items at least', () => {
    for (const mode of ['matchPairs', 'memory'] as const) {
      const r = makeRound(s, mode, 'a', seeded(3))
      if (r.mode !== 'matchPairs' && r.mode !== 'memory') throw new Error('mode')
      expect(r.items.length).toBeGreaterThanOrEqual(2)
      for (const id of r.items) expect(r.balls.filter((b) => b.item === id).map((b) => b.case).sort()).toEqual(['lower', 'upper'])
    }
  })
  it('a trace round has one ball to draw and others that stay', () => {
    const r = makeRound(s, 'trace', 'a', seeded(4))
    expect(r.balls.filter((b) => b.right)).toHaveLength(1)
    expect(r.balls).toHaveLength(3)
  })
})
