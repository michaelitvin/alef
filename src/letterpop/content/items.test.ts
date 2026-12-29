import { describe, expect, it } from 'vitest'
import { ITEMS, itemOf, lookalikes, PAIR_IDS } from './items'
import { ALL_IN_ORDER, DEFAULT_GROUPS, missingFromGroups } from '../logic/order'

describe('the items', () => {
  it('has 26 letters, the pairs, and the sequences, with unique ids', () => {
    expect(ITEMS.filter((i) => i.kind === 'letter')).toHaveLength(26)
    expect(ITEMS.filter((i) => i.kind === 'pair')).toHaveLength(PAIR_IDS.length)
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
  })
  it('asks a letter by its name and a pair by its sound', () => {
    expect(itemOf('b').voice).toBe('ln-b')
    expect(itemOf('sh').voice).toBe('snd-sh')
    expect(itemOf('sha').voice).toBe('sq-sha')
  })
  it('has no `au` (the parent left it out) and keeps the parent\'s pairs', () => {
    expect(ITEMS.some((i) => i.id === 'au')).toBe(false)
    for (const p of ['ch', 'sh', 'ea', 'ou']) expect(ITEMS.some((i) => i.id === p)).toBe(true)
  })
  it('knows the look-alikes of b and of a pair', () => {
    expect(lookalikes('b').sort()).toEqual(['d', 'p', 'q'])
    expect(lookalikes('sh')).toContain('ch')
  })
})

describe('the order', () => {
  it('puts every item in one group, the parent\'s first groups first', () => {
    expect(missingFromGroups()).toEqual([])
    expect(ALL_IN_ORDER).toHaveLength(ITEMS.length)
    expect(DEFAULT_GROUPS[0]).toEqual(['a', 'm', 's', 't', 'p', 'n'])
    expect(DEFAULT_GROUPS[1]).toEqual(['i', 'o', 'u', 'e'])
  })
})
