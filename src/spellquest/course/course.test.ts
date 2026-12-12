import { describe, expect, it } from 'vitest'
import { HEBREW } from './hebrew'
import { ENGLISH } from '../english/course'
import { cycleOf } from '../logic/run'
import { screensOfStage } from '../logic/stages'
import { spellQuestTelemetry } from '../telemetry'
import { SPELLQUEST_LOG } from '../telemetryLog'

describe('the course', () => {
  it("the Hebrew course is today's modules", () => {
    expect(HEBREW.stages.screensOfStage).toBe(screensOfStage)
    expect(HEBREW.stages.order).toEqual(['tower', 'broom', 'cauldron', 'ladder', 'ghosts', 'doors', 'spell', 'draw', 'draw-hand'])
    for (const st of [1, 2, 3, 4] as const) expect(HEBREW.stages.orderOf(st).filter((s) => cycleOf(st, true).includes(s))).toEqual(cycleOf(st, true))
    expect(ENGLISH.stages.orderOf(1)).toBe(ENGLISH.stages.order)
    expect(ENGLISH.stages.orderOf(ENGLISH.stages.maxStage)).toBe(ENGLISH.stages.order)
    expect(ENGLISH.stages.visitOf(ENGLISH.stages.maxStage)).toBe(ENGLISH.stages.visit)
    expect(HEBREW.telemetry).toBe(spellQuestTelemetry)
    expect(HEBREW.log).toBe(SPELLQUEST_LOG)
    expect(HEBREW.dir).toBe('rtl')
  })
})
